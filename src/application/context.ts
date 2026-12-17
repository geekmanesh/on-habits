import type {
  CheckInRepository,
  HabitRepository,
  MemberRepository,
} from "../domain/repositories/ports";

export type ApplicationContext = {
  timeZone: string;
  members: MemberRepository;
  habits: HabitRepository;
  checkIns: CheckInRepository;
};