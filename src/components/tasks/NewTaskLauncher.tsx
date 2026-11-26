import { getTaskFormOptions } from "@/lib/tasks/queries";
import { NewTaskButton } from "./NewTaskButton";

/**
 * Top-bar "+ مهمة جديدة": loads the project/task options for the form.
 * Reads the session → render inside <Suspense fallback={<NewTaskButtonFallback />}>.
 */
export async function NewTaskLauncher() {
  const options = await getTaskFormOptions();
  return <NewTaskButton options={options} compact />;
}
