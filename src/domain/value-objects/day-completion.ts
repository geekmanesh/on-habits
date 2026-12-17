export type DayCompletion = {
  dayKey: string;
  /** Habits due that day */
  due: number;
  /** Habits marked done that day */
  done: number;
};

/** A good day: all due habits done (e.g. 3/3). Zero due habits → not a streak day. */
export function isGoodDay(c: DayCompletion): boolean {
  return c.due > 0 && c.done === c.due;
}