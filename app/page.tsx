"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import PositionBoard from "../components/PositionBoard";

type Profile = { id: string; full_name: string; role: "admin" | "coach" | "student" | "parent" };
type Homework = {
  id: string; title: string; description: string; due_at: string | null; position_fen: string | null; created_at: string;
  creator?: { full_name: string } | null; assignment_students?: { student_id: string }[];
  submissions?: { id: string; student_id: string; answer_text: string; feedback: string | null; score: number | null; submitted_at: string; reviewed_at: string | null }[];
};
type Student = { id: string; full_name: string };

function isValidFen(fen: string) {
  const parts = fen.trim().split(/\s+/);
  if (parts.length !== 6 || !["w", "b"].includes(parts[1]) || !/^(-|K?Q?k?q?)$/.test(parts[2]) || !/^(-|[a-h][36])$/.test(parts[3]) || !/^\d+$/.test(parts[4]) || !/^[1-9]\d*$/.test(parts[5])) return false;
  const ranks = parts[0].split("/");
  return ranks.length === 8 && ranks.every(rank => {
    let count = 0;
    for (const c of rank) {
      if (/^[1-8]$/.test(c)) count += Number(c);
      else if (/^[prnbqkPRNBQK]$/.test(c)) count++;
      else return false;
    }
    return count === 8;
  });
}
