import type { ComponentProps } from "react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/** Record navigation uses clear underlined tabs with horizontal mobile scrolling. */
export function RecordTabsList({ className, ...props }: ComponentProps<typeof TabsList>) {
  return <TabsList {...props} className={cn("h-auto group-data-[orientation=horizontal]/tabs:h-auto max-w-full w-full flex-nowrap overflow-x-auto justify-start rounded-none border-0 border-b border-line bg-transparent p-0", className)} />;
}

export function RecordTabsTrigger({ className, ...props }: ComponentProps<typeof TabsTrigger>) {
  return <TabsTrigger {...props} className={cn("min-h-11 flex-none rounded-none px-4 py-3 text-sm", className)} />;
}
