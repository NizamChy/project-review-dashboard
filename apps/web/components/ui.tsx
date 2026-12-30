import type { ComponentProps } from "react";
import { STATUS_NAMES, type Status } from "@/lib/projects";

const looks = {
  main: "bg-ink text-white hover:bg-[#2c4070]",
  plain: "border border-ink/40 bg-white text-ink hover:border-ink",
  pen: "border border-pen bg-white text-pen hover:bg-pen hover:text-white",
};

export const buttonLook = (look: keyof typeof looks = "main") =>
  `inline-flex min-h-11 items-center justify-center rounded px-5 py-2 text-center font-semibold disabled:opacity-60 ${looks[look]}`;

export function Button({
  look,
  className = "",
  ...props
}: ComponentProps<"button"> & { look?: keyof typeof looks }) {
  return <button type="button" {...props} className={`${buttonLook(look)} ${className}`} />;
}

type FieldProps = { label: string; name: string; hint?: string; errors?: string[] } & (
  ({ long?: false } & ComponentProps<"input">) | ({ long: true } & ComponentProps<"textarea">)
);

/** A question of a form, with its hint or what is wrong with the answer. */
export function Field({ label, hint, errors, ...input }: FieldProps) {
  const { name } = input;
  const shared = {
    id: name,
    "aria-invalid": !!errors,
    "aria-describedby": errors || hint ? `${name}-hint` : undefined,
    className: `mt-1 block w-full rounded border bg-white px-3 py-2 ${errors ? "border-pen" : "border-ink/50"}`,
  };
  let box;
  if (input.long) {
    const { long: _, ...rest } = input;
    box = <textarea rows={5} {...rest} {...shared} />;
  } else {
    const { long: _, ...rest } = input;
    box = <input {...rest} {...shared} />;
  }
  return (
    <div>
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      {box}
      {(errors || hint) && (
        <p id={`${name}-hint`} className={`mt-1 text-base ${errors ? "text-pen" : "text-ink-soft"}`}>
          {errors?.[0] ?? hint}
        </p>
      )}
    </div>
  );
}

export function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="border-l-4 border-pen bg-pen/5 px-4 py-2 text-pen">
      {children}
    </p>
  );
}

const marks: Record<Status, string> = {
  PENDING: "border-ink-soft text-ink-soft",
  APPROVED: "border-pass text-pass -rotate-3",
  REJECTED: "border-pen text-pen -rotate-3",
};

/** The status, like the stamp on a marked paper. */
export function Mark({ status }: { status: Status }) {
  return (
    <span className={`inline-block rounded border-2 px-2 font-slab text-base font-semibold ${marks[status]}`}>
      {STATUS_NAMES[status]}
    </span>
  );
}
