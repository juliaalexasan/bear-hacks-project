import { cn } from "@/lib/utils";

export function SkillPills({
  skills,
  className,
}: {
  skills: string[];
  className?: string;
}) {
  if (!skills.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {skills.map((skill) => (
        <span
          key={skill}
          className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
        >
          {skill}
        </span>
      ))}
    </div>
  );
}
