import { CopyCommand } from './copy-command';

// Numbered getting-started steps, each with an optional command to copy.
export function Steps({ steps }: { steps: { text: React.ReactNode; command?: string }[] }) {
  return (
    <ol className="mx-auto flex max-w-lg flex-col gap-3 text-left">
      {steps.map((step, i) => (
        <li key={i} className="flex gap-3">
          <span
            aria-hidden="true"
            className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium"
          >
            {i + 1}
          </span>
          <div className="flex min-w-0 flex-col items-start gap-1.5 pt-0.5">
            <span className="text-foreground text-sm">{step.text}</span>
            {step.command && <CopyCommand command={step.command} />}
          </div>
        </li>
      ))}
    </ol>
  );
}
