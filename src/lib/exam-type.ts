import { cookies } from "next/headers";
import { isExamType, type ExamType } from "./constants";

/** Mention sélectionnée (cookie « exam »), carte de résident par défaut. */
export async function currentExamType(): Promise<ExamType> {
  const v = (await cookies()).get("exam")?.value;
  return isExamType(v) ? v : "CR";
}
