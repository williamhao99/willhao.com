import Link from "next/link";
import { projects } from "@/app/projects/projects";
import type { Project } from "@/app/projects/projects";
import ledger from "@/components/ledger/Ledger.module.css";

interface ProjectRowsProps {
  featured?: boolean;
}

function renderName(project: Project) {
  if (!project.link) return project.title;

  if (project.link.startsWith("/")) {
    return (
      <Link
        href={project.link}
        className={ledger.rowLink}
      >
        {project.title}
        <span
          className={ledger.mark}
          aria-hidden="true"
        >
          →
        </span>
      </Link>
    );
  }
  return (
    <a
      href={project.link}
      className={ledger.rowLink}
      target="_blank"
      rel="noopener noreferrer"
    >
      {project.title}
      <span className="visually-hidden"> (opens in new tab)</span>
    </a>
  );
}

export default function ProjectRows({ featured }: ProjectRowsProps) {
  let Heading: "h2" | "h3" = "h2";
  if (featured) Heading = "h3";

  const rows = [];
  for (let i = 0; i < projects.length; i++) {
    const project = projects[i];
    if (!project) continue;
    if (featured && !project.featured) continue;

    let award = null;
    if (project.award) {
      award = <div className={ledger.award}>{project.award}</div>;
    }

    rows.push(
      <li
        key={project.title}
        className={ledger.row}
      >
        <span className={ledger.when}>{project.date}</span>
        <div>
          <Heading className="subheading">{renderName(project)}</Heading>
          <p>{project.description}</p>
          {award}
        </div>
      </li>,
    );
  }
  return <>{rows}</>;
}
