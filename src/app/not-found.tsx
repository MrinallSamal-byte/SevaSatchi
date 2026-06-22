import Link from "next/link";

/** Bilingual 404 page — replaces Next.js's default English not-found screen. */
export default function NotFound() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center px-4 py-16 text-center"
    >
      <div className="w-full rounded-2xl border border-border bg-card p-6 shadow-sm">
        <p className="font-serif text-4xl font-bold text-primary">404</p>
        <h1 className="mt-2 font-serif text-xl font-bold text-foreground">
          Page not found
        </h1>
        <p className="mt-1 text-base text-muted-foreground" lang="hi">
          पृष्ठ नहीं मिला
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The page you are looking for may have moved. Go back to the SevaSaathi
          home page to find schemes, scholarships and jobs.
          <br />
          <span lang="hi">
            जिस पृष्ठ की आप तलाश कर रहे हैं वह हट गया हो सकता है। योजनाएँ, छात्रवृत्ति
            और नौकरियाँ खोजने के लिए मुख्य पृष्ठ पर जाएँ।
          </span>
        </p>
        <Link
          href="/"
          className="gov-btn mt-5 inline-flex h-10 items-center justify-center gap-1.5 bg-primary px-5 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90"
        >
          Go to home / मुख्य पृष्ठ पर जाएँ
        </Link>
      </div>
    </main>
  );
}
