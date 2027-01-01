import * as React from "react";
import { Box } from "@idenflu/idf-ui-react";

/**
 * Replaces the title of the Sections below it and adds actions beside it. The playground shows one
 * props editor at a time, so it names the section after the component and links to its document.
 */
export const SectionHeadingContext = React.createContext<{
  title: string;
  actions: React.ReactNode;
  Description?: React.ComponentType<{text: string}>;
} | null>(null);

export const Section = ({
  id,
  title,
  description,
  className = "",
  numbered = true,
  part,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  className?: string;
  numbered?: boolean;
  /** Mark the start of a reference group without adding a second anchor to the contents. */
  part?: "React API" | "동작과 스타일";
  children: React.ReactNode;
}) => {
  const heading = React.useContext(SectionHeadingContext);
  const Description = heading?.Description;
  return (
    <Box
      as="section"
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={`idenflu-ui-section ${className}`}
    >
      <header className="idenflu-ui-section-heading">
        {part && <p data-section-part="">{part}</p>}
        <h2
          className="idenflu-ui-section-title"
          id={id ? `${id}-title` : undefined}
          tabIndex={id ? -1 : undefined}
          data-unnumbered={id && !numbered ? "" : undefined}
        >
          {heading?.title ?? title}
        </h2>
        {heading?.actions}
        {description && (Description
          ? <Description text={description} />
          : <p className="idenflu-ui-section-description">{description}</p>)}
      </header>
      {children && (
        <div className="idenflu-ui-section-content">{children}</div>
      )}
    </Box>
  );
};
