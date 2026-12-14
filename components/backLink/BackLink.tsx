import Link from "next/link";
import styles from "./BackLink.module.css";

export const HOME_LINK = {
  href: "/",
  label: "Back to home",
  destination: "Home",
};

interface BackLinkProps {
  href: string;
  label: string;
  destination?: string;
  variant?: "top" | "inline";
}

export default function BackLink({
  href,
  label,
  destination,
  variant = "top",
}: BackLinkProps) {
  let text = null;
  if (destination) {
    text = <span className={styles.destination}>{destination}</span>;
  }

  return (
    <Link
      href={href}
      className={styles[variant]}
      aria-label={label}
    >
      <span aria-hidden="true">←</span>
      {text}
    </Link>
  );
}
