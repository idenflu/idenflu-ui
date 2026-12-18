import * as React from "react";
import { Box } from "@idenflu/mono-react";

export const Section = ({
  id,
  title,
  description,
  className = "",
  numbered = true,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  className?: string;
  numbered?: boolean;
  children: React.ReactNode;
}) => {
  return (
    <Box
      as="section"
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={`idenflu-mono-section ${className}`}
    >
      <header className="idenflu-mono-section-heading">
        <h2
          className="idenflu-mono-section-title"
          id={id ? `${id}-title` : undefined}
          tabIndex={id ? -1 : undefined}
          data-unnumbered={id && !numbered ? "" : undefined}
        >
          {title}
        </h2>
        {description && (
          <p className="idenflu-mono-section-description">{description}</p>
        )}
      </header>
      {children && (
        <div className="idenflu-mono-section-content">{children}</div>
      )}
    </Box>
  );
};
