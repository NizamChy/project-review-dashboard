"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { ProjectLinks } from "@/components/ProjectLinks";
import { Button, Field, Mark, Problem } from "@/components/ui";
import { Waiting } from "@/components/Waiting";
import { api, messageOf } from "@/lib/api";
import { day, STATUS_NAMES, type MentorProject, type Status } from "@/lib/projects";
import { useUser } from "@/lib/useUser";

type Filter = Status | "ALL";
type Stats = Record<"total" | "pending" | "approved" | "rejected", number>;

const FILTERS: [Filter, string, keyof Stats][] = [
  ["PENDING", STATUS_NAMES.PENDING, "pending"],
  ["APPROVED", STATUS_NAMES.APPROVED, "approved"],
  ["REJECTED", STATUS_NAMES.REJECTED, "rejected"],
  ["ALL", "All", "total"],
];

interface List {
  /** The filter and page this list belongs to. */
  of: string;
  projects: MentorProject[];
  pages: number;
}

export default function DashboardPage() {
  const user = useUser("MENTOR");
  return user && <Desk name={user.name} />;
}

function Desk({ name }: { name: string }) {
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [list, setList] = useState<List | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** The project someone chose. Without one, wide screens show the first of the list. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const wanted = `${filter} ${page}`;
  useEffect(() => {
    let left = false;
    Promise.all([
      api<{ projects: MentorProject[]; pagination: { totalPages: number } }>(
        `/projects?status=${filter}&page=${page}&limit=10`,
      ),
      api<{ stats: Stats }>("/projects/stats"),
    ])
      .then(([{ projects, pagination }, counts]) => {
        if (left) return;
        setStats(counts.stats);
        // The last project of the last page was just reviewed.
        if (page > pagination.totalPages) setPage(pagination.totalPages);
        else setList({ of: `${filter} ${page}`, projects, pages: pagination.totalPages });
      })
      .catch((error) => !left && setProblem(messageOf(error)));
    return () => {
      left = true;
    };
  }, [filter, page, reload]);

  const shown = list?.of === wanted ? list : null;
  const projects = shown?.projects ?? [];
  const open = projects.find(({ id }) => id === openId) ?? projects[0];

  const show = (nextFilter: Filter, nextPage: number) => {
    setFilter(nextFilter);
    setPage(nextPage);
    setOpenId(null);
    setProblem(null);
    setDone(null);
  };
  const refresh = () => {
    setProblem(null);
    setReload(reload + 1);
  };
  const reviewed = (project: MentorProject) => {
    setDone(`${project.name} is ${STATUS_NAMES[project.status].toLowerCase()}.`);
    if (list && filter === "PENDING") {
      const at = projects.findIndex(({ id }) => id === project.id);
      const rest = projects.filter(({ id }) => id !== project.id);
      setList({ ...list, projects: rest });
      setOpenId((rest[at] ?? rest[0])?.id ?? null);
    } else if (list) {
      setList({ ...list, projects: projects.map((old) => (old.id === project.id ? project : old)) });
    }
    refresh();
    window.scrollTo(0, 0);
  };

  return (
    <>
      <Header name={name} />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <div className={openId ? "hidden md:block" : ""}>
          <h1 className="text-3xl md:text-4xl">Projects to review</h1>
          <div role="group" aria-label="Show" className="mt-4 flex flex-wrap gap-2">
            {FILTERS.map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => show(value, 1)}
                className="min-h-11 rounded border border-ink/40 px-3 font-semibold hover:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {label} {stats && <span className="font-normal">{stats[count]}</span>}
              </button>
            ))}
          </div>
        </div>
        <p role="status" className="wrap-anywhere">
          {done && <span className="block pt-3 font-semibold">{done}</span>}
        </p>
        {problem && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Problem>{problem}</Problem>
            <Button onClick={refresh}>Try again</Button>
          </div>
        )}
        {!shown && !problem && <Waiting>Loading projects…</Waiting>}
        {shown && projects.length === 0 && (
          <p className="sheet mt-3 text-xl">
            {filter === "PENDING"
              ? "Nothing is waiting. Every project has been reviewed."
              : "There are none of these yet."}
          </p>
        )}

        {open && (
          <div className="mt-3 grid items-start gap-6 md:grid-cols-[18rem_1fr] lg:grid-cols-[22rem_1fr]">
            <div className={openId ? "hidden md:block" : ""}>
              <ul className="space-y-1">
                {projects.map((project) => (
                  <li key={project.id}>
                    <button
                      type="button"
                      aria-current={project.id === open.id || undefined}
                      onClick={() => {
                        setOpenId(project.id);
                        setDone(null);
                        window.scrollTo(0, 0);
                      }}
                      className="block w-full bg-white/50 px-4 py-3 text-left hover:bg-white md:aria-[current]:bg-white"
                    >
                      <span className="block truncate font-slab text-xl font-semibold">{project.name}</span>
                      <span className="flex justify-between gap-3 text-base">
                        <span className="truncate">{project.student.name}</span>
                        <span className="shrink-0">
                          {filter === "ALL" ? STATUS_NAMES[project.status] : day(project.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {shown && shown.pages > 1 && (
                <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-2">
                  <Button look="plain" disabled={page === 1} onClick={() => show(filter, page - 1)}>
                    Previous
                  </Button>
                  <span>
                    {page} of {shown.pages}
                  </span>
                  <Button look="plain" disabled={page === shown.pages} onClick={() => show(filter, page + 1)}>
                    Next
                  </Button>
                </nav>
              )}
            </div>

            <div className={openId ? "" : "hidden md:block"}>
              <button
                type="button"
                onClick={() => setOpenId(null)}
                className="mb-2 min-h-11 font-semibold underline underline-offset-4 md:hidden"
              >
                Back to the list
              </button>
              <Submission key={open.id} project={open} onReviewed={reviewed} />
            </div>
          </div>
        )}
      </main>
    </>
  );
}

function Submission({
  project,
  onReviewed,
}: {
  project: MentorProject;
  onReviewed: (project: MentorProject) => void;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const waiting = project.status === "PENDING";

  const review = async (status: Status) => {
    if (status === "REJECTED" && !note.trim()) {
      setProblem("Write what to change before you reject.");
      document.getElementById("note")?.focus();
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const answer = await api<{ project: MentorProject }>(`/projects/${project.id}/review`, "PATCH", {
        status,
        reviewNote: note,
      });
      onReviewed(answer.project);
    } catch (error) {
      setProblem(messageOf(error));
    }
    setBusy(false);
  };

  return (
    <article className="sheet">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-3xl leading-tight wrap-anywhere">{project.name}</h2>
        <Mark status={project.status} />
      </div>
      <p className="mt-1 wrap-anywhere text-ink-soft">
        By {project.student.name}, handed in {day(project.createdAt)}
      </p>
      <div className="mt-3">
        <ProjectLinks project={project} />
      </div>
      <p className="mt-4 max-w-prose wrap-anywhere whitespace-pre-line">{project.description}</p>
      {project.reviewNote && (
        <p className="mt-4 max-w-prose wrap-anywhere whitespace-pre-line text-pen">
          {waiting && "Last time: "}
          {project.reviewNote}
        </p>
      )}
      {waiting && (
        <div className="mt-6 space-y-4 border-t border-line pt-5">
          <Field
            long
            rows={3}
            label="Your note"
            name="note"
            hint="The student sees it. A rejection needs one."
            maxLength={1000}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setProblem(null);
            }}
            errors={problem ? [problem] : undefined}
          />
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} onClick={() => void review("APPROVED")}>
              Approve
            </Button>
            <Button look="pen" disabled={busy} onClick={() => void review("REJECTED")}>
              Reject
            </Button>
          </div>
          {busy && <Waiting>Saving…</Waiting>}
        </div>
      )}
    </article>
  );
}
