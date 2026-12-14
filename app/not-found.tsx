import type { Metadata } from "next";
import BackLink, { HOME_LINK } from "@/components/backLink/BackLink";
import styles from "./status.module.css";

export const metadata: Metadata = {
  title: "404 - Page not found",
};

// Match the pixel grid and palette of the homepage knight.
function Four() {
  return (
    <svg
      viewBox="0 0 22 28"
      shapeRendering="crispEdges"
    >
      <path
        fill="#0055aa"
        fillRule="evenodd"
        d="M12 0H19V16H22V21H19V28H13V21H0V14H2V12H4V10H6V8H8V6H10V4H12ZM13 7H12V9H10V11H8V13H6V16H13Z"
      />
      <path
        fill="#1177cc"
        d="M12 0H19V2H12ZM10 4H12V6H10ZM8 6H10V8H8ZM6 8H8V10H6ZM4 10H6V12H4ZM2 12H4V14H2ZM0 14H2V16H0ZM6 16H13V18H6ZM19 16H22V18H19Z"
      />
      <path
        fill="#004488"
        d="M0 19H22V21H0ZM13 26H19V28H13ZM13 7H15V16H13Z"
      />
    </svg>
  );
}

export default function NotFound() {
  return (
    <>
      <div
        className={styles.code}
        aria-hidden="true"
      >
        <Four />
        <span className={styles.knight} />
        <Four />
      </div>
      <h1>
        <span className="visually-hidden">404 - </span>Page not found
      </h1>
      <BackLink
        {...HOME_LINK}
        variant="inline"
      />
    </>
  );
}
