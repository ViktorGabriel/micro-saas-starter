export default function DashboardLoading() {
  return (
    <div className="mx-auto flex max-w-6xl animate-pulse flex-col gap-8" aria-busy="true" aria-label="Carregando dashboard">
      <div className="h-9 w-48 rounded-control bg-ink/5" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-32 rounded-panel bg-ink/5" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="h-80 rounded-panel bg-ink/5 xl:col-span-3" />
        <div className="h-80 rounded-panel bg-ink/5 xl:col-span-2" />
      </div>
      <div className="h-96 rounded-panel bg-ink/5" />
    </div>
  );
}
