import * as React from "react";
import { Box } from "@idenflu/idf-ui-react";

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
      className={`idenflu-ui-section ${className}`}
    >
      <header className="idenflu-ui-section-heading">
        <h2
          className="idenflu-ui-section-title"
          id={id ? `${id}-title` : undefined}
          tabIndex={id ? -1 : undefined}
          data-unnumbered={id && !numbered ? "" : undefined}
        >
          {title}
        </h2>
        {description && (
          <p className="idenflu-ui-section-description">{description}</p>
        )}
      </header>
      {children && (
        <div className="idenflu-ui-section-content">{children}</div>
      )}
    </Box>
  );
};
