import { isWebAddress, type Project } from "@/lib/projects";

export function ProjectLinks({ project }: { project: Project }) {
  const links: [string, string | null][] = [
    ["Code", project.repoUrl],
    ["Live site", project.liveUrl],
  ];
  return (
    <p className="flex flex-wrap gap-x-5">
      {links.map(
        ([label, link]) =>
          isWebAddress(link) && (
            <a
              key={label}
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 font-semibold wrap-anywhere underline underline-offset-4"
            >
              {label}: {link.replace(/^https?:\/\/(www\.)?|\/$/gi, "")}
            </a>
          ),
      )}
    </p>
  );
}
