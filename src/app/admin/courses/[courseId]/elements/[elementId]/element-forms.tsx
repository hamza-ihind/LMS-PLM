"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  saveQuiz,
  saveTextElement,
  saveVideoElement,
  type ElementFormState,
  type QuizInput,
} from "../../../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const textarea =
  "w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Status({ state, pending }: { state: ElementFormState; pending: boolean }) {
  if (state?.error) return <span className="text-sm text-destructive">{state.error}</span>;
  if (state?.saved && !pending) return <span className="text-sm text-muted-foreground">Saved.</span>;
  return null;
}

export function TextElementForm({ element }: { element: { id: string; title: string; body: string | null } }) {
  const [state, action, pending] = useActionState(saveTextElement.bind(null, element.id), undefined);
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" defaultValue={element.title} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="body">Content</Label>
        <textarea id="body" name="body" defaultValue={element.body ?? ""} rows={18} className={`${textarea} font-mono`} />
        <p className="text-xs text-muted-foreground">
          Markdown works: # Heading, **bold**, *italic*, - lists, [links](https://…) and tables.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save page"}</Button>
        <Status state={state} pending={pending} />
      </div>
    </form>
  );
}

export function VideoElementForm({
  element,
}: {
  element: { id: string; title: string; videoUrl: string | null; body: string | null };
}) {
  const [state, action, pending] = useActionState(saveVideoElement.bind(null, element.id), undefined);
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" defaultValue={element.title} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="videoUrl">Video link</Label>
        <Input
          id="videoUrl"
          name="videoUrl"
          type="url"
          defaultValue={element.videoUrl ?? ""}
          placeholder="https://www.youtube.com/watch?v=…"
          required
        />
        <p className="text-xs text-muted-foreground">YouTube, Vimeo, or a direct link to an .mp4 file.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="body">Notes under the video (optional)</Label>
        <textarea id="body" name="body" defaultValue={element.body ?? ""} rows={6} className={textarea} />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save video"}</Button>
        <Status state={state} pending={pending} />
      </div>
    </form>
  );
}

type Draft = QuizInput["questions"];

const emptyQuestion = (): Draft[number] => ({
  prompt: "",
  options: [
    { text: "", correct: true },
    { text: "", correct: false },
  ],
});

export function QuizElementForm({
  element,
}: {
  element: { id: string; title: string; passMark: number | null; questions: Draft };
}) {
  const [title, setTitle] = useState(element.title);
  const [passMark, setPassMark] = useState(element.passMark ?? 70);
  const [questions, setQuestions] = useState<Draft>(element.questions.length ? element.questions : [emptyQuestion()]);
  const [state, setState] = useState<ElementFormState>(undefined);
  const [pending, setPending] = useState(false);

  const update = (qi: number, fn: (q: Draft[number]) => Draft[number]) =>
    setQuestions((qs) => qs.map((q, i) => (i === qi ? fn(q) : q)));

  async function save() {
    setPending(true);
    setState(await saveQuiz(element.id, { title, passMark, questions }));
    setPending(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="passMark">Pass mark (%)</Label>
          <Input
            id="passMark"
            type="number"
            min={1}
            max={100}
            value={passMark}
            onChange={(e) => setPassMark(Number(e.target.value))}
          />
        </div>
      </div>

      <ol className="flex flex-col gap-4">
        {questions.map((question, qi) => (
          <li key={qi} className="flex flex-col gap-3 rounded-lg border bg-card p-4">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-semibold text-muted-foreground">Question {qi + 1}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ml-auto"
                disabled={questions.length === 1}
                onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}
              >
                <Trash2 className="size-4" /> Remove question
              </Button>
            </div>
            <Input
              aria-label={`Question ${qi + 1}`}
              placeholder="Type the question"
              value={question.prompt}
              onChange={(e) => update(qi, (q) => ({ ...q, prompt: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">Tick every correct answer.</p>
            {question.options.map((option, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label={`Answer ${oi + 1} is correct`}
                  checked={option.correct}
                  onChange={(e) =>
                    update(qi, (q) => ({
                      ...q,
                      options: q.options.map((o, i) => (i === oi ? { ...o, correct: e.target.checked } : o)),
                    }))
                  }
                  className="size-4"
                />
                <Input
                  aria-label={`Answer ${oi + 1}`}
                  placeholder={`Answer ${oi + 1}`}
                  value={option.text}
                  onChange={(e) =>
                    update(qi, (q) => ({
                      ...q,
                      options: q.options.map((o, i) => (i === oi ? { ...o, text: e.target.value } : o)),
                    }))
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Remove answer"
                  disabled={question.options.length <= 2}
                  onClick={() => update(qi, (q) => ({ ...q, options: q.options.filter((_, i) => i !== oi) }))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => update(qi, (q) => ({ ...q, options: [...q.options, { text: "", correct: false }] }))}
            >
              <Plus className="size-4" /> Add answer
            </Button>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={() => setQuestions((qs) => [...qs, emptyQuestion()])}>
          <Plus className="size-4" /> Add question
        </Button>
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? "Saving…" : "Save quiz"}
        </Button>
        <Status state={state} pending={pending} />
      </div>
    </div>
  );
}
