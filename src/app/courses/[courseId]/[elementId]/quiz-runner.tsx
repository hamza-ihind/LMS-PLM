"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { submitQuiz, type QuizResult } from "../../quiz-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Question = { id: string; prompt: string; multiple: boolean; options: { id: string; text: string }[] };

export function QuizRunner({
  elementId,
  passMark,
  questions,
  bestScore,
}: {
  elementId: string;
  passMark: number;
  questions: Question[];
  bestScore: number | null;
}) {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [pending, setPending] = useState(false);

  const answered = questions.filter((q) => (answers[q.id] ?? []).length > 0).length;

  function choose(question: Question, optionId: string, checked: boolean) {
    setAnswers((prev) => {
      const current = prev[question.id] ?? [];
      const next = question.multiple
        ? checked
          ? [...current, optionId]
          : current.filter((id) => id !== optionId)
        : [optionId];
      return { ...prev, [question.id]: next };
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setResult(await submitQuiz(elementId, answers));
    setPending(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function retry() {
    setAnswers({});
    setResult(null);
  }

  if (questions.length === 0) {
    return <p className="text-muted-foreground">This quiz has no questions yet.</p>;
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {result ? (
        <div
          role="status"
          className={cn(
            "flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 p-5",
            result.passed ? "border-done bg-done/5" : "border-destructive bg-destructive/5",
          )}
        >
          <div>
            <p className="font-display text-2xl font-semibold">
              {result.error ?? (result.passed ? `Passed with ${result.score}%` : `${result.score}%, not passed yet`)}
            </p>
            {!result.error && (
              <p className="text-sm text-muted-foreground">
                {result.passed
                  ? "This quiz is now marked as done."
                  : `You need ${result.passMark}% to pass. Check the questions marked below and try again.`}
              </p>
            )}
          </div>
          <Button type="button" variant="outline" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {questions.length} questions · pass mark {passMark}%
          {bestScore !== null && ` · your best score so far: ${bestScore}%`}
        </p>
      )}

      <ol className="flex flex-col gap-4">
        {questions.map((question, qi) => {
          const verdict = result?.correct[question.id];
          return (
            <li key={question.id} className="rounded-lg border bg-card p-5">
              <fieldset disabled={!!result}>
                <legend className="flex w-full items-start justify-between gap-3">
                  <span className="font-medium">
                    <span className="text-muted-foreground">{qi + 1}.</span> {question.prompt}
                  </span>
                  {verdict === true && <CheckCircle2 className="size-5 shrink-0 text-done" aria-label="Correct" />}
                  {verdict === false && <XCircle className="size-5 shrink-0 text-destructive" aria-label="Incorrect" />}
                </legend>
                {question.multiple && <p className="mt-1 text-xs text-muted-foreground">Choose all that apply.</p>}
                <div className="mt-3 flex flex-col gap-2">
                  {question.options.map((option) => {
                    const checked = (answers[question.id] ?? []).includes(option.id);
                    return (
                      <label
                        key={option.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm",
                          checked ? "border-primary bg-accent" : "hover:bg-accent/50",
                        )}
                      >
                        <input
                          type={question.multiple ? "checkbox" : "radio"}
                          name={question.id}
                          checked={checked}
                          onChange={(e) => choose(question, option.id, e.target.checked)}
                          className="size-4 accent-[var(--primary)]"
                        />
                        {option.text}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      {!result && (
        <div className="flex items-center gap-3">
          <Button type="submit" size="lg" disabled={pending || answered < questions.length}>
            {pending ? "Checking…" : "Submit answers"}
          </Button>
          <span className="text-sm text-muted-foreground">
            {answered} of {questions.length} answered
          </span>
        </div>
      )}
    </form>
  );
}
