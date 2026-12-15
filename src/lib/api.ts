import { NextResponse } from "next/server";
import { isExamType, type ExamType } from "./constants";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
export const examParam = (v: unknown): ExamType => (isExamType(v) ? v : "CR");
