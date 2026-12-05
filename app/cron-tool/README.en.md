Build a Quartz-style expression by selecting seconds, minutes, hours, day of month, month, day of week and year. Choose every value, an interval, a list or a range for each field. The expression and schedule description update together.

| Field             | Values                         |
| ----------------- | ------------------------------ |
| Second and minute | 0–59                           |
| Hour              | 0–23                           |
| Day of month      | 1–31 or ?                      |
| Month             | 1–12                           |
| Day of week       | 1–7 or ?, starting with Sunday |
| Year              | 1970–2099 or \*                |

## Parse a schedule

Paste a six- or seven-field expression and load it into the editor. Six fields imply `*` for the year. Exactly one of day of month and day of week must be `?`. Advanced Quartz symbols such as L, W and # and cloud scheduler wrappers such as rate(...) are unsupported.

| Schedule               | Expression         |
| ---------------------- | ------------------ |
| Daily at 09:00         | `0 0 9 * * ? *`    |
| Every five minutes     | `0 0/5 * * * ? *`  |
| Weekdays at 09:30      | `0 30 9 ? * 2-6 *` |
| First day of the month | `0 0 0 1 * ? *`    |
| January 1              | `0 0 0 1 1 ? *`    |
