import DataPipelineAnimation from "./flows/data-pipeline/DataPipelineAnimation";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-8">
      <div className="w-[960px] max-w-full">
        <DataPipelineAnimation fileIconUrl="/icons/file-icon.png" />
      </div>
    </div>
  );
}
