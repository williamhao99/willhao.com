import Script from "next/script";

export default function GoogleAnalytics() {
  if (process.env.NODE_ENV !== "production") return null;

  const GATag = process.env.GA_MEASUREMENT_ID;
  if (!GATag) {
    console.warn(
      "Google Analytics: GA_MEASUREMENT_ID is not set in environment variables",
    );
    return null;
  }

  return (
    <>
      <Script src={"https://www.googletagmanager.com/gtag/js?id=" + GATag} />
      <Script
        id="google-analytics"
        dangerouslySetInnerHTML={{
          __html:
            "window.dataLayer = window.dataLayer || [];" +
            "function gtag(){dataLayer.push(arguments);}" +
            "gtag('js', new Date());" +
            "gtag('config', '" +
            GATag +
            "');",
        }}
      />
    </>
  );
}
