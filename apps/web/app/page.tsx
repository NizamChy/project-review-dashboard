import Link from "next/link";
import { buttonLook, Mark } from "@/components/ui";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 md:py-10">
      <div className="flex items-center justify-between">
        <p className="font-slab text-2xl font-semibold">Project Review</p>
        <Link href="/login" className="flex min-h-11 items-center font-semibold underline underline-offset-4">
          Log in
        </Link>
      </div>

      <div className="mt-8 grid items-start gap-10 md:mt-14 md:grid-cols-[1fr_24rem] md:gap-14">
        <div>
          <h1 className="text-5xl leading-none md:text-7xl">
            <span className="block">Hand in your project.</span> <span className="block">Get a review.</span>
          </h1>
          <p className="mt-6 max-w-lg text-xl">
            Send the link of your repository. A mentor reads the code, then approves it or writes what to
            change.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className={buttonLook()}>
              Hand in a project
            </Link>
            <Link href="/login" className={buttonLook("plain")}>
              Review as a mentor
            </Link>
          </div>
        </div>

        <figure>
          <div className="sheet">
            <div className="flex items-start justify-between gap-4">
              <p className="font-slab text-2xl leading-tight font-semibold">Weather app</p>
              <Mark status="REJECTED" />
            </div>
            <p className="mt-3">Shows the forecast for the next five days in the city you search for.</p>
            <p className="mt-4 text-pen">
              Nice layout. Show a message when the city is not found, then hand it in again.
            </p>
          </div>
          <figcaption className="mt-2 text-base">An example of a review</figcaption>
        </figure>
      </div>

      <section className="mt-14 border-t border-ink/30 pt-6 md:mt-20">
        <h2 className="text-2xl">Have these ready</h2>
        <ul className="mt-3 grid gap-x-10 gap-y-3 md:grid-cols-3">
          <li>A public repository on GitHub, GitLab or Bitbucket. Each one can be handed in once.</li>
          <li>A few sentences about what the project does and what you built.</li>
          <li>A link to the running project, if there is one.</li>
        </ul>
      </section>
    </main>
  );
}
