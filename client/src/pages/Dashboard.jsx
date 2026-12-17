import Navbar from '../components/Navbar';

export default function Dashboard() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-2xl bg-white p-8 shadow">
          <h2 className="text-xl font-bold">You are logged in</h2>
          <p className="mt-2 text-slate-500">Your readings will appear here in the next stage.</p>
        </div>
      </main>
    </>
  );
}