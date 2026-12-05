import { sourceT } from "@/lib/source-translation";
import type { TFunction } from "i18next";
import type {
  CronDayStrategy,
  CronFieldKey,
  CronFieldMeta,
  CronFieldMode,
  CronFieldState,
  CronIssue,
  CronIssueSeverity,
  CronToolState,
  ParseResult,
} from "./type";

export const CRON_FIELD_ORDER: CronFieldKey[] = [
  "second",
  "minute",
  "hour",
  "dayOfMonth",
  "month",
  "dayOfWeek",
  "year",
];

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_MIN = 1970;
const YEAR_MAX = 2099;

function createNumberOptions(
  min: number,
  max: number,
  formatter: (value: number) => string = String,
) {
  return Array.from({ length: max - min + 1 }, (_, index) => {
    const value = min + index;

    return { value: String(value), label: formatter(value) };
  });
}

function createIssue(
  id: string,
  severity: CronIssueSeverity,
  message: string,
): CronIssue {
  return { id, severity, message };
}

function createFieldState(
  mode: CronFieldMode,
  meta: CronFieldMeta,
  overrides: Partial<CronFieldState> = {},
): CronFieldState {
  return {
    mode,
    values: mode === "specific" ? meta.defaultValue : "",
    start: meta.defaultValue,
    end: String(Math.min(meta.max, Number(meta.defaultValue) + 1)),
    step: meta.defaultStep,
    ...overrides,
  };
}

function fieldStateToCron(meta: CronFieldMeta, field: CronFieldState) {
  if (field.mode === "unspecified") return "?";
  if (field.mode === "every") return "*";

  if (field.mode === "interval") {
    const start = normalizeSingleValue(field.start, meta) ?? meta.min;
    const step =
      normalizePositiveInteger(field.step) ?? Number(meta.defaultStep);

    return `${start}/${step}`;
  }

  if (field.mode === "range") {
    const start = normalizeSingleValue(field.start, meta) ?? meta.min;
    const end = normalizeSingleValue(field.end, meta) ?? meta.max;

    return `${start}-${end}`;
  }

  const values = normalizeValues(field.values, meta);

  return values.length ? values.join(",") : meta.defaultValue;
}

function resolveDayStrategy(
  dayOfMonth: string,
  dayOfWeek: string,
): CronDayStrategy | null {
  if (dayOfMonth === "?" && dayOfWeek !== "?") return "dayOfWeek";
  if (dayOfWeek === "?" && dayOfMonth !== "?") return "dayOfMonth";

  return null;
}

function normalizeValues(values: string, meta: CronFieldMeta) {
  return [
    ...new Set(
      values
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .map(Number)
        .filter(
          (value) =>
            Number.isInteger(value) && value >= meta.min && value <= meta.max,
        ),
    ),
  ].sort((left, right) => left - right);
}

function normalizeSingleValue(value: string, meta: CronFieldMeta) {
  const number = Number(value);

  return Number.isInteger(number) && number >= meta.min && number <= meta.max
    ? number
    : null;
}

function normalizePositiveInteger(value: string) {
  const number = Number(value);

  return Number.isInteger(number) && number > 0 ? number : null;
}

function getSingleSpecificValue(meta: CronFieldMeta, field: CronFieldState) {
  if (field.mode !== "specific") return null;
  const values = normalizeValues(field.values, meta);

  return values.length === 1 ? values[0] : null;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export async function copyToClipboard(value: string) {
  await navigator.clipboard.writeText(value);
}

export function createCronToolMessages(t: TFunction) {
  const CRON_FIELD_MODE_OPTIONS: Array<{
    value: Exclude<CronFieldMode, "unspecified">;
    label: string;
  }> = [
    { value: "every", label: t("cron-tool:everyOne", "每一") },
    { value: "interval", label: t("cron-tool:cycle", "周期") },
    { value: "specific", label: t("cron-tool:assign", "指定") },
    { value: "range", label: t("cron-tool:scope", "范围") },
  ];

  const WEEKDAY_LABELS: Record<number, string> = {
    1: t("cron-tool:sunday", "周日"),
    2: t("cron-tool:monday", "周一"),
    3: t("cron-tool:tuesday", "周二"),
    4: t("cron-tool:wednesday", "周三"),
    5: t("cron-tool:thursday", "周四"),
    6: t("cron-tool:friday", "周五"),
    7: t("cron-tool:saturday", "周六"),
  };

  const CRON_FIELD_META: Record<CronFieldKey, CronFieldMeta> = {
    second: {
      key: "second",
      label: t("cron-tool:sec", "秒"),
      unit: t("cron-tool:sec", "秒"),
      min: 0,
      max: 59,
      defaultValue: "0",
      defaultStep: "5",
      options: createNumberOptions(0, 59),
      supportsUnspecified: false,
    },
    minute: {
      key: "minute",
      label: t("cron-tool:min", "分"),
      unit: t("cron-tool:min2", "分钟"),
      min: 0,
      max: 59,
      defaultValue: "0",
      defaultStep: "5",
      options: createNumberOptions(0, 59),
      supportsUnspecified: false,
    },
    hour: {
      key: "hour",
      label: t("cron-tool:hours", "时"),
      unit: t("cron-tool:hours2", "小时"),
      min: 0,
      max: 23,
      defaultValue: "9",
      defaultStep: "1",
      options: createNumberOptions(0, 23, (value) =>
        t("cron-tool:hour", "{{value0}}时", { value0: value }),
      ),
      supportsUnspecified: false,
    },
    dayOfMonth: {
      key: "dayOfMonth",
      label: t("cron-tool:day", "日"),
      unit: t("cron-tool:day", "日"),
      min: 1,
      max: 31,
      defaultValue: "1",
      defaultStep: "1",
      options: createNumberOptions(1, 31, (value) =>
        t("cron-tool:day2", "{{value0}}日", { value0: value }),
      ),
      supportsUnspecified: true,
    },
    month: {
      key: "month",
      label: t("cron-tool:month", "月"),
      unit: t("cron-tool:months", "个月"),
      min: 1,
      max: 12,
      defaultValue: "1",
      defaultStep: "1",
      options: createNumberOptions(1, 12, (value) =>
        t("cron-tool:month2", "{{value0}}月", { value0: value }),
      ),
      supportsUnspecified: false,
    },
    dayOfWeek: {
      key: "dayOfWeek",
      label: t("cron-tool:week", "周"),
      unit: t("cron-tool:ohGod", "天"),
      min: 1,
      max: 7,
      defaultValue: "2",
      defaultStep: "1",
      options: createNumberOptions(1, 7, (value) => WEEKDAY_LABELS[value]),
      supportsUnspecified: true,
    },
    year: {
      key: "year",
      label: t("cron-tool:year", "年"),
      unit: t("cron-tool:year", "年"),
      min: YEAR_MIN,
      max: YEAR_MAX,
      defaultValue: String(CURRENT_YEAR),
      defaultStep: "1",
      options: [],
      supportsUnspecified: false,
    },
  };

  const CRON_PRESET_OPTIONS = [
    {
      id: "daily-9",
      label: t("cron-tool:label09PerDay", "每天 09:00"),
      expression: "0 0 9 * * ? *",
    },
    {
      id: "every-5-minutes",
      label: t("cron-tool:every5Minutes", "每 5 分钟"),
      expression: "0 0/5 * * * ? *",
    },
    {
      id: "weekday-930",
      label: t("cron-tool:label0930Chile", "工作日 09:30"),
      expression: "0 30 9 ? * 2-6 *",
    },
    {
      id: "monthly-first",
      label: t("cron-tool:label1Month", "每月 1 日"),
      expression: "0 0 0 1 * ? *",
    },
    {
      id: "yearly",
      label: t("cron-tool:label1JanuaryOfEachYear", "每年 1 月 1 日"),
      expression: "0 0 0 1 1 ? *",
    },
  ];

  function normalizeState(state: CronToolState): CronToolState {
    const fields = { ...state.fields };

    if (state.dayStrategy === "dayOfMonth") {
      fields.dayOfWeek = createFieldState(
        "unspecified",
        CRON_FIELD_META.dayOfWeek,
      );
      if (fields.dayOfMonth.mode === "unspecified") {
        fields.dayOfMonth = createFieldState(
          "every",
          CRON_FIELD_META.dayOfMonth,
        );
      }
    } else {
      fields.dayOfMonth = createFieldState(
        "unspecified",
        CRON_FIELD_META.dayOfMonth,
      );
      if (fields.dayOfWeek.mode === "unspecified") {
        fields.dayOfWeek = createFieldState("every", CRON_FIELD_META.dayOfWeek);
      }
    }

    return { ...state, fields };
  }

  function createDefaultCronToolState(): CronToolState {
    const fields: Record<CronFieldKey, CronFieldState> = {
      second: createFieldState("specific", CRON_FIELD_META.second, {
        values: "0",
      }),
      minute: createFieldState("specific", CRON_FIELD_META.minute, {
        values: "0",
      }),
      hour: createFieldState("specific", CRON_FIELD_META.hour, { values: "9" }),
      dayOfMonth: createFieldState("every", CRON_FIELD_META.dayOfMonth),
      month: createFieldState("every", CRON_FIELD_META.month),
      dayOfWeek: createFieldState("unspecified", CRON_FIELD_META.dayOfWeek),
      year: createFieldState("every", CRON_FIELD_META.year),
    };
    const state: CronToolState = {
      expression: "",
      fields,
      dayStrategy: "dayOfMonth",
    };

    return syncExpression(state);
  }

  function syncExpression(state: CronToolState): CronToolState {
    const normalized = normalizeState(state);

    return {
      ...normalized,
      expression: buildCronExpression(normalized),
    };
  }

  function buildCronExpression(state: CronToolState): string {
    const normalized = normalizeState(state);

    return CRON_FIELD_ORDER.map((key) =>
      fieldStateToCron(CRON_FIELD_META[key], normalized.fields[key]),
    ).join(" ");
  }

  function parseCronExpression(expression: string): ParseResult {
    const text = expression.trim().replace(/\s+/g, " ");
    const issues: CronIssue[] = [];

    if (!text) {
      return {
        ok: false,
        issues: [
          createIssue(
            "empty",
            "danger",
            t("cron-tool:pleaseEnterACronExpression", "请输入 cron 表达式。"),
          ),
        ],
      };
    }

    if (/^(cron|rate)\s*\(/i.test(text)) {
      return {
        ok: false,
        issues: [
          createIssue(
            "wrapper-unsupported",
            "danger",
            t(
              "cron-tool:theCurrentToolOnlySupportsDirectInput6",
              "当前工具只支持直接输入 6 或 7 字段表达式，不支持 cron(...) 或 rate(...）。",
            ),
          ),
        ],
      };
    }

    if (/[LW#]/i.test(text)) {
      return {
        ok: false,
        issues: [
          createIssue(
            "advanced-unsupported",
            "danger",
            t(
              "cron-tool:theCurrentToolDoesNotSupportAdvancedQuartz",
              "当前工具暂不支持 L、W、# 等高级 Quartz 符号。",
            ),
          ),
        ],
      };
    }

    const parts = text.split(" ");

    if (parts.length !== 6 && parts.length !== 7) {
      return {
        ok: false,
        issues: [
          createIssue(
            "field-count",
            "danger",
            t(
              "cron-tool:theCronExpressionMustBe6FieldsOr",
              "cron 表达式必须是 6 字段或 7 字段：秒 分 时 日 月 周 年。",
            ),
          ),
        ],
      };
    }

    const normalizedParts = parts.length === 6 ? [...parts, "*"] : parts;

    if (parts.length === 6) {
      issues.push(
        createIssue(
          "year-added",
          "info",
          t(
            "cron-tool:processedYearRoundAndAutomaticallyCompletedYearRound",
            "已按全年处理，自动补全年字段 *。",
          ),
        ),
      );
    }

    const [second, minute, hour, dayOfMonth, month, dayOfWeek, year] =
      normalizedParts;
    const dayStrategy = resolveDayStrategy(dayOfMonth, dayOfWeek);

    if (!dayStrategy) {
      return {
        ok: false,
        issues: [
          createIssue(
            "day-strategy",
            "danger",
            t(
              "cron-tool:dateFieldAndWeekFieldMustHaveOnly",
              "日期字段和星期字段必须有且只有一个为 ?。例如：0 30 9 ? * 2-6 *。",
            ),
          ),
        ],
      };
    }

    const parsedFields = {
      second: parseFieldToken(second, CRON_FIELD_META.second),
      minute: parseFieldToken(minute, CRON_FIELD_META.minute),
      hour: parseFieldToken(hour, CRON_FIELD_META.hour),
      dayOfMonth: parseFieldToken(dayOfMonth, CRON_FIELD_META.dayOfMonth),
      month: parseFieldToken(month, CRON_FIELD_META.month),
      dayOfWeek: parseFieldToken(dayOfWeek, CRON_FIELD_META.dayOfWeek),
      year: parseFieldToken(year, CRON_FIELD_META.year),
    } satisfies Record<CronFieldKey, ReturnType<typeof parseFieldToken>>;

    const parseIssues = CRON_FIELD_ORDER.flatMap(
      (key) => parsedFields[key].issues,
    );

    if (parseIssues.some((issue) => issue.severity === "danger")) {
      return { ok: false, issues: [...issues, ...parseIssues] };
    }

    const state = syncExpression({
      expression: normalizedParts.join(" "),
      fields: {
        second: parsedFields.second.field,
        minute: parsedFields.minute.field,
        hour: parsedFields.hour.field,
        dayOfMonth: parsedFields.dayOfMonth.field,
        month: parsedFields.month.field,
        dayOfWeek: parsedFields.dayOfWeek.field,
        year: parsedFields.year.field,
      },
      dayStrategy,
    });

    return {
      ok: true,
      state,
      issues: [...issues, ...validateCronState(state)],
    };
  }

  function parseFieldToken(token: string, meta: CronFieldMeta) {
    const issues: CronIssue[] = [];
    const value = token.trim();

    if (value === "?") {
      if (!meta.supportsUnspecified) {
        issues.push(
          createIssue(
            `${meta.key}-question`,
            "danger",
            t(
              "cron-tool:onlyTheDayOfMonthAndDayOf",
              "{{value0}}字段不能使用 ?。只有日和周字段支持 ?。",
              { value0: meta.label },
            ),
          ),
        );
      }

      return {
        field: createFieldState("unspecified", meta),
        issues,
      };
    }

    if (value === "*") {
      return { field: createFieldState("every", meta), issues };
    }

    if (value.includes("/")) {
      const match = value.match(/^(\*|\d+)\/(\d+)$/);

      if (!match) {
        issues.push(
          createIssue(
            `${meta.key}-interval-format`,
            "danger",
            t(
              "cron-tool:useStartIntervalForForExample05",
              "{{value0}}字段的周期格式应为 起始值/间隔，例如 0/5。",
              { value0: meta.label },
            ),
          ),
        );
        return { field: createFieldState("interval", meta), issues };
      }

      const start = match[1] === "*" ? String(meta.min) : match[1];
      const step = match[2];
      issues.push(...validateSingleValue(start, meta));
      issues.push(...validateStep(step, meta));

      return {
        field: createFieldState("interval", meta, { start, step }),
        issues,
      };
    }

    if (value.includes("-") && !value.includes(",")) {
      const match = value.match(/^(\d+)-(\d+)$/);

      if (!match) {
        issues.push(
          createIssue(
            `${meta.key}-range-format`,
            "danger",
            t(
              "cron-tool:useStartEndForForExample15",
              "{{value0}}字段的范围格式应为 起始值-结束值，例如 1-5。",
              { value0: meta.label },
            ),
          ),
        );
        return { field: createFieldState("range", meta), issues };
      }

      const [, start, end] = match;
      issues.push(...validateRange(start, end, meta));

      return {
        field: createFieldState("range", meta, { start, end }),
        issues,
      };
    }

    if (/^\d+(,\d+)*$/.test(value)) {
      issues.push(...validateValues(value, meta));

      return {
        field: createFieldState("specific", meta, {
          values: normalizeValues(value, meta).join(","),
        }),
        issues,
      };
    }

    if (value.includes(",") || value.includes("-")) {
      issues.push(
        createIssue(
          `${meta.key}-mixed-format`,
          "danger",
          t(
            "cron-tool:useEitherAListOrARangeFor",
            "{{value0}}字段暂不支持列表和范围混合，请使用纯列表或纯范围。",
            { value0: meta.label },
          ),
        ),
      );
    } else {
      issues.push(
        createIssue(
          `${meta.key}-invalid-token`,
          "danger",
          t(
            "cron-tool:useANumberListRangeOrIntervalFor",
            "{{value0}}字段只能使用数字、*、?、列表、范围或周期。",
            { value0: meta.label },
          ),
        ),
      );
    }

    return { field: createFieldState("every", meta), issues };
  }

  function validateCronState(state: CronToolState): CronIssue[] {
    const normalized = normalizeState(state);
    const issues: CronIssue[] = [];

    for (const key of CRON_FIELD_ORDER) {
      const meta = CRON_FIELD_META[key];
      const field = normalized.fields[key];

      if (field.mode === "unspecified") {
        if (!meta.supportsUnspecified) {
          issues.push(
            createIssue(
              `${key}-unspecified`,
              "danger",
              t(
                "cron-tool:theFieldDoesNotAccept",
                "{{value0}}字段不能使用 ?。",
                { value0: meta.label },
              ),
            ),
          );
        }
        continue;
      }

      if (field.mode === "every") continue;

      if (field.mode === "interval") {
        issues.push(...validateSingleValue(field.start, meta));
        issues.push(...validateStep(field.step, meta));
        continue;
      }

      if (field.mode === "range") {
        issues.push(...validateRange(field.start, field.end, meta));
        continue;
      }

      issues.push(...validateValues(field.values, meta));
    }

    return issues;
  }

  function validateValues(values: string, meta: CronFieldMeta): CronIssue[] {
    const issues: CronIssue[] = [];
    const parts = values
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (parts.length === 0) {
      return [
        createIssue(
          `${meta.key}-empty-values`,
          "danger",
          t(
            "cron-tool:selectAtLeastOneValueFor",
            "{{value0}}字段至少需要选择一个值。",
            { value0: meta.label },
          ),
        ),
      ];
    }

    for (const part of parts) {
      issues.push(...validateSingleValue(part, meta));
    }

    return issues;
  }

  function validateRange(
    start: string,
    end: string,
    meta: CronFieldMeta,
  ): CronIssue[] {
    const issues = [
      ...validateSingleValue(start, meta),
      ...validateSingleValue(end, meta),
    ];
    const startNumber = Number(start);
    const endNumber = Number(end);

    if (issues.length === 0 && meta.key === "year" && startNumber > endNumber) {
      issues.push(
        createIssue(
          `${meta.key}-range-order`,
          "danger",
          t(
            "cron-tool:theStartOfTheRangeMustBeAt",
            "{{value0}}字段的范围起始值不能大于结束值。",
            { value0: meta.label },
          ),
        ),
      );
    }

    return issues;
  }

  function validateStep(step: string, meta: CronFieldMeta): CronIssue[] {
    const number = Number(step);
    const maxStep = meta.max - meta.min + 1;

    if (!/^\d+$/.test(step) || number < 1 || number > maxStep) {
      return [
        createIssue(
          `${meta.key}-step`,
          "danger",
          t(
            "cron-tool:theIntervalMustBeAnIntegerFrom1",
            "{{value0}}字段的周期必须是 1-{{value1}} 之间的整数。",
            { value0: meta.label, value1: maxStep },
          ),
        ),
      ];
    }

    return [];
  }

  function validateSingleValue(
    value: string,
    meta: CronFieldMeta,
  ): CronIssue[] {
    const number = Number(value);

    if (!/^\d+$/.test(value) || number < meta.min || number > meta.max) {
      return [
        createIssue(
          `${meta.key}-value`,
          "danger",
          t(
            "cron-tool:theFieldMustBeBetweenAnd",
            "{{value0}}字段必须在 {{value1}}-{{value2}} 之间。",
            { value0: meta.label, value1: meta.min, value2: meta.max },
          ),
        ),
      ];
    }

    return [];
  }

  function describeCronExpression(state: CronToolState): string {
    const issues = validateCronState(state);

    if (issues.some((issue) => issue.severity === "danger")) {
      return t(
        "cron-tool:thereIsAnErrorInTheExpressionPlease",
        "表达式存在错误，请先修正字段。",
      );
    }

    const normalized = normalizeState(state);
    const year = describeDateField(
      CRON_FIELD_META.year,
      normalized.fields.year,
    );
    const month = describeDateField(
      CRON_FIELD_META.month,
      normalized.fields.month,
    );
    const day =
      normalized.dayStrategy === "dayOfMonth"
        ? describeDateField(
            CRON_FIELD_META.dayOfMonth,
            normalized.fields.dayOfMonth,
          )
        : describeDateField(
            CRON_FIELD_META.dayOfWeek,
            normalized.fields.dayOfWeek,
          );
    const time = describeTime(normalized);

    return t(
      "cron-tool:runsAt",
      "{{value0}}{{value1}}{{value2}} {{value3}} 执行",
      { value0: year, value1: month, value2: day, value3: time },
    );
  }

  function describeTime(state: CronToolState) {
    const hour = getSingleSpecificValue(
      CRON_FIELD_META.hour,
      state.fields.hour,
    );
    const minute = getSingleSpecificValue(
      CRON_FIELD_META.minute,
      state.fields.minute,
    );
    const second = getSingleSpecificValue(
      CRON_FIELD_META.second,
      state.fields.second,
    );

    if (hour !== null && minute !== null && second !== null) {
      return `${pad(hour)}:${pad(minute)}:${pad(second)}`;
    }

    return [
      describeDateField(CRON_FIELD_META.hour, state.fields.hour),
      describeDateField(CRON_FIELD_META.minute, state.fields.minute),
      describeDateField(CRON_FIELD_META.second, state.fields.second),
    ].join("、");
  }

  function describeDateField(meta: CronFieldMeta, field: CronFieldState) {
    if (field.mode === "unspecified") return "";

    if (field.mode === "every") {
      if (meta.key === "second") return t("cron-tool:everySecond", "每秒");
      if (meta.key === "minute") return t("cron-tool:everyMinute", "每分钟");
      if (meta.key === "hour") return t("cron-tool:hours3", "每小时");
      if (meta.key === "dayOfMonth") return t("cron-tool:daily", "每日");
      if (meta.key === "month") return t("cron-tool:monthly", "每月");
      if (meta.key === "dayOfWeek") return t("cron-tool:everyDay", "每天");
      return t("cron-tool:annual", "每年");
    }

    if (field.mode === "interval") {
      return t(
        "cron-tool:everyStartingAt",
        "从{{value0}}开始每{{value1}}{{value2}}",
        {
          value0: formatValue(Number(field.start), meta),
          value1: field.step,
          value2: meta.unit,
        },
      );
    }

    if (field.mode === "range") {
      return t("cron-tool:through", "{{value0}}至{{value1}}", {
        value0: formatValue(Number(field.start), meta),
        value1: formatValue(Number(field.end), meta),
      });
    }

    const values = normalizeValues(field.values, meta);

    return values.map((value) => formatValue(value, meta)).join("、");
  }

  function formatValue(value: number, meta: CronFieldMeta) {
    if (meta.key === "second")
      return t("cron-tool:seconds", "{{value0}}秒", { value0: value });
    if (meta.key === "minute")
      return t("cron-tool:minutes", "{{value0}}分", { value0: value });
    if (meta.key === "hour")
      return t("cron-tool:hour", "{{value0}}时", { value0: value });
    if (meta.key === "dayOfMonth")
      return t("cron-tool:day3", "第{{value0}}日", { value0: value });
    if (meta.key === "month")
      return t("cron-tool:month2", "{{value0}}月", { value0: value });
    if (meta.key === "dayOfWeek")
      return (
        WEEKDAY_LABELS[value] ??
        t("cron-tool:weekday", "周{{value0}}", { value0: value })
      );

    return t("cron-tool:year2", "{{value0}}年", { value0: value });
  }
  return {
    CRON_FIELD_MODE_OPTIONS,
    CRON_FIELD_META,
    CRON_PRESET_OPTIONS,
    createDefaultCronToolState,
    syncExpression,
    buildCronExpression,
    parseCronExpression,
    validateCronState,
    describeCronExpression,
  };
}
export const {
  CRON_FIELD_MODE_OPTIONS,
  CRON_FIELD_META,
  CRON_PRESET_OPTIONS,
  createDefaultCronToolState,
  syncExpression,
  buildCronExpression,
  parseCronExpression,
  validateCronState,
  describeCronExpression,
} = createCronToolMessages(sourceT);
