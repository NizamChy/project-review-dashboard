"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Header } from "@/components/Header";
import { ProjectLinks } from "@/components/ProjectLinks";
import { Button, Field, Mark, Problem } from "@/components/ui";
import { Waiting } from "@/components/Waiting";
import { api, ApiError, messageOf } from "@/lib/api";
import { day, type Project } from "@/lib/projects";
import { useUser } from "@/lib/useUser";

export default function SubmitPage() {
  const user = useUser("STUDENT");
  return user && <StudentPage name={user.name} />;
}

function StudentPage({ name }: { name: string }) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** The rejected project that is being handed in again. */
  const [again, setAgain] = useState<Project | null>(null);
  /** The name of the project that was just handed in. */
  const [sent, setSent] = useState<string | null>(null);
  const form = useRef<HTMLElement>(null);

  useEffect(() => {
    let left = false;
    api<{ projects: Project[] }>("/projects/mine")
      .then((data) => !left && setProjects(data.projects))
      .catch((error) => !left && setProblem(messageOf(error)));
    return () => {
      left = true;
    };
  }, [attempt]);

  const startAgain = (project: Project) => {
    setAgain(project);
    setSent(null);
    form.current?.scrollIntoView();
    form.current?.focus();
  };

  return (
    <>
      <Header name={name} />
      <main className="mx-auto grid max-w-6xl items-start gap-6 px-4 pb-16 lg:grid-cols-2">
        <section ref={form} tabIndex={-1} aria-labelledby="form-title" className="sheet outline-none">
          <h1 id="form-title" className="text-3xl wrap-anywhere">
            {again ? `Hand in ${again.name} again` : "Hand in a project"}
          </h1>
          <ProjectForm
            key={again?.id ?? "new"}
            start={again}
            onCancel={() => setAgain(null)}
            onStart={() => setSent(null)}
            onSent={(project) => {
              setSent(project.name);
              setAgain(null);
              setProjects((old) => [project, ...(old ?? []).filter(({ id }) => id !== project.id)]);
            }}
          />
          <p role="status" className="mt-4 font-semibold wrap-anywhere text-pass">
            {sent && `${sent} is handed in and waits for a review.`}
          </p>
        </section>

        <section aria-labelledby="mine-title">
          <h2 id="mine-title" className="text-3xl">
            Your projects
          </h2>
          <div className="mt-4 space-y-4">
            {!projects && !problem && <Waiting>Loading your projects…</Waiting>}
            {!projects && problem && (
              <>
                <Problem>{problem}</Problem>
                <Button
                  onClick={() => {
                    setProblem(null);
                    setAttempt(attempt + 1);
                  }}
                >
                  Try again
                </Button>
              </>
            )}
            {projects?.length === 0 && (
              <p>Nothing yet. What you hand in shows up here, with the mentor’s note.</p>
            )}
            {projects?.map((project) => (
              <article key={project.id} className="sheet">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-2xl leading-tight wrap-anywhere">{project.name}</h3>
                  <Mark status={project.status} />
                </div>
                <p className="text-base text-ink-soft">
                  Handed in {day(project.createdAt)}
                  {project.reviewedAt &&
                    project.status !== "PENDING" &&
                    `, reviewed ${day(project.reviewedAt)}`}
                </p>
                <ProjectLinks project={project} />
                {project.reviewNote && (
                  <p className="mt-2 wrap-anywhere whitespace-pre-line text-pen">
                    {project.status === "PENDING" && "Last time: "}
                    {project.reviewNote}
                  </p>
                )}
                {project.status === "REJECTED" && (
                  <Button look="plain" className="mt-4" onClick={() => startAgain(project)}>
                    Hand in again
                  </Button>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function ProjectForm({
  start,
  onStart,
  onSent,
  onCancel,
}: {
  start: Project | null;
  onStart: () => void;
  onSent: (project: Project) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const fields = error instanceof ApiError ? error.fields : {};

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    onStart();
    try {
      const answers = { ...Object.fromEntries(new FormData(form)), ...(start && { repoUrl: start.repoUrl }) };
      const { project } = await api<{ project: Project }>("/projects", "POST", answers);
      form.reset();
      onSent(project);
    } catch (reason) {
      setError(reason);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <Field
        label="Project name"
        name="name"
        defaultValue={start?.name}
        required
        minLength={3}
        maxLength={120}
        errors={fields.name}
      />
      <Field
        label="Repository link"
        name="repoUrl"
        type="url"
        placeholder="https://github.com/you/project"
        defaultValue={start?.repoUrl}
        readOnly={!!start}
        required
        maxLength={500}
        hint={
          start
            ? "The same repository goes back to the mentor."
            : "On GitHub, GitLab or Bitbucket. It has to be public."
        }
        errors={fields.repoUrl}
      />
      <Field
        label="Live link (optional)"
        name="liveUrl"
        type="url"
        placeholder="https://"
        defaultValue={start?.liveUrl ?? ""}
        maxLength={500}
        errors={fields.liveUrl}
      />
      <Field
        long
        label="About the project"
        name="description"
        defaultValue={start?.description}
        hint="What does it do, and what did you build? At least 30 characters."
        required
        minLength={30}
        maxLength={3000}
        errors={fields.description}
      />
      <p className="text-base text-ink-soft">
        The mentor’s desk is open to visitors of this demo. They can see your name and your project, but not
        your email.
      </p>
      {error ? <Problem>{messageOf(error)}</Problem> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {start ? "Hand in again" : "Hand in"}
        </Button>
        {start && (
          <Button look="plain" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
      {busy && <Waiting>Handing in…</Waiting>}
    </form>
  );
}
