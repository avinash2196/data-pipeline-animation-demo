/**
 * App.tsx
 *
 * Application entry point. Renders the DataPipelineAnimation at full viewport
 * width on a neutral slate background. The `loop` prop is enabled so visitors
 * can watch the animation replay continuously without any interaction.
 *
 * In a real application you would embed DataPipelineAnimation inside a
 * larger dashboard or documentation page and control `start`/`loop` via
 * application state.
 */
import DataPipelineAnimation from "./flows/data-pipeline/DataPipelineAnimation";

export default function App() {
  return (
    <DataPipelineAnimation loop loopDelayMs={1200} />
  );
}
