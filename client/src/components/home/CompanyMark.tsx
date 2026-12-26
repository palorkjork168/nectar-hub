import { useState } from "react";

/** The company's own logo, or its initials when it has none or the file doesn't load. */
export default function CompanyMark({ name, logo }: { name: string; logo?: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="company-mark" aria-hidden="true">
      {logo && !failed
        ? <img src={logo} alt="" onError={() => setFailed(true)} />
        : name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}
    </span>
  );
}
