export const site = {
  name: "Vite template",
  title: "Vite signal graph",
  description:
    "This React template shows how Vite updates components, Tailwind CSS styles them, and Effect Schema validates an email in the browser.",
  imageAlt:
    "A gold lightning bolt connects six violet module nodes above the words “Vite signal graph”.",
};

export const showcase = {
  stackTitle: "How a change reaches the browser",
  stackSummary: "Edit src/app.tsx to see Vite update the running app as you save.",
  nodes: [
    { name: "compiler", detail: "Vite transforms the edited module." },
    { name: "styles", detail: "Tailwind CSS maps utility classes to styles." },
    { name: "schema", detail: "Effect Schema checks form input." },
    { name: "runtime", detail: "React renders the result with Base UI controls." },
  ],
  validationTitle: "Validate an email locally",
  validationSummary:
    "Effect Schema checks the address and returns a typed email or a validation error. The address stays in your browser.",
} as const;
