import { Copy } from "lucide-react";
import { Button } from "lynote-ui/button";
import { Input } from "lynote-ui/input";
import { Label } from "lynote-ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "lynote-ui/table";
import { useT } from "next-i18next/client";
import { useId, useState, type FC } from "react";

import { cn } from "@/lib/utils";

import { useSubnetCalculatorContext } from "../context";

const ONE = BigInt(1);
const PAGE_SIZE = BigInt(20);

/** 表格可从任意位置生成当前页，避免分配巨大的 IPv6 子网数组。 */
interface PropsType {
  title: string;
  columns: string[];
  count: bigint;
  getRow: (index: bigint) => { cells: string[]; copy?: string };
  disabled?: boolean;
  copyPage?: boolean;
  /** 第二列较长时，在窄屏移到首列下方。 */
  stackSecondColumn?: boolean;
}

export const ResultTable: FC<PropsType> = ({
  title,
  columns,
  count,
  getRow,
  disabled,
  copyPage,
  stackSecondColumn,
}) => {
  const { t } = useT();
  const { copy } = useSubnetCalculatorContext();
  const [page, setPage] = useState(ONE);
  const [jump, setJump] = useState("");
  const [jumpError, setJumpError] = useState(false);
  const jumpId = useId();
  const pages = (count + PAGE_SIZE - ONE) / PAGE_SIZE;
  const current = page > pages ? pages : page;
  const offset = (current - ONE) * PAGE_SIZE;
  const length = Number(
    count - offset > PAGE_SIZE ? PAGE_SIZE : count - offset,
  );
  const rows = Array.from({ length }, (_, index) =>
    getRow(offset + BigInt(index)),
  );
  const copyRows = rows.map((row) => row.copy).filter(Boolean);

  function goTo(target: bigint) {
    setPage(target);
    setJump("");
    setJumpError(false);
  }

  return (
    <section className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{title}</h3>
        {copyPage && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => void copy(copyRows.join("\n"))}
          >
            <Copy aria-hidden="true" />
            {t("subnet-calculator:copyThisPageCidr", "复制本页 CIDR")}
          </Button>
        )}
      </div>
      <div className="min-w-0 rounded-md border">
        <Table className="table-fixed" aria-label={title}>
          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <TableHead
                  scope="col"
                  key={column}
                  className={cn(
                    "h-auto py-2 whitespace-normal",
                    stackSecondColumn && index === 1 && "hidden sm:table-cell",
                    index > 0 &&
                      (columns.length === 4
                        ? "w-[18%]"
                        : columns.length === 3
                          ? "w-1/4"
                          : "w-2/5"),
                  )}
                >
                  {column}
                  {stackSecondColumn && index === 0 && (
                    <span className="sm:hidden"> / {columns[1]}</span>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ cells, copy: rowCopy }, index) => (
              <TableRow key={(offset + BigInt(index)).toString()}>
                {cells.map((cell, column) => (
                  <TableCell
                    key={columns[column]}
                    className={cn(
                      "align-top wrap-anywhere whitespace-normal",
                      column === 0 && "font-mono",
                      stackSecondColumn &&
                        column === 1 &&
                        "hidden sm:table-cell",
                    )}
                  >
                    {column === 0 && rowCopy ? (
                      <div className="flex items-start justify-between gap-1">
                        <span className="min-w-0">{cell}</span>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={t(
                            "subnet-calculator:copy",
                            "复制 {{value0}}",
                            { value0: rowCopy },
                          )}
                          disabled={disabled}
                          onClick={() => void copy(rowCopy)}
                        >
                          <Copy aria-hidden="true" />
                        </Button>
                      </div>
                    ) : (
                      cell
                    )}
                    {stackSecondColumn && column === 0 && (
                      <p className="mt-1 text-xs text-muted-foreground sm:hidden">
                        {cells[1]}
                      </p>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {pages > ONE && (
        <div className="space-y-2">
          <p
            className="text-sm wrap-anywhere text-muted-foreground"
            aria-live="polite"
          >
            {t("subnet-calculator:article", "第")}
            {current.toString()} / {pages.toString()}
            {t("subnet-calculator:page", "页")}
          </p>
          <nav
            className="flex flex-wrap gap-2"
            aria-label={t("subnet-calculator:pagination", "{{value0}}分页", {
              value0: title,
            })}
          >
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={current === ONE}
              onClick={() => goTo(ONE)}
            >
              {t("subnet-calculator:homePage", "首页")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={current === ONE}
              onClick={() => goTo(current - ONE)}
            >
              {t("subnet-calculator:previousPage", "上一页")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={current === pages}
              onClick={() => goTo(current + ONE)}
            >
              {t("subnet-calculator:nextPage", "下一页")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={current === pages}
              onClick={() => goTo(pages)}
            >
              {t("subnet-calculator:lastPage", "末页")}
            </Button>
          </nav>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const target = /^\d{1,39}$/.test(jump.trim())
                ? BigInt(jump.trim())
                : BigInt(0);
              if (target >= ONE && target <= pages) goTo(target);
              else setJumpError(true);
            }}
          >
            <Label htmlFor={jumpId}>
              {t("subnet-calculator:jumpPageNumbers", "跳转页码")}
            </Label>
            <Input
              id={jumpId}
              aria-invalid={jumpError || undefined}
              className="w-28 min-w-0 font-mono"
              inputMode="numeric"
              maxLength={39}
              value={jump}
              onChange={(event) => {
                setJump(event.target.value);
                setJumpError(false);
              }}
            />
            <Button type="submit" size="sm" variant="outline">
              {t("subnet-calculator:jump", "跳转")}
            </Button>
            {jumpError && (
              <p role="alert" className="w-full text-sm text-destructive">
                {t(
                  "subnet-calculator:pleaseEnterAValidPageNumber",
                  "请输入有效的页码。",
                )}
              </p>
            )}
          </form>
        </div>
      )}
    </section>
  );
};
