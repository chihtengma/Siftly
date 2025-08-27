import { createRoot } from 'react-dom/client';

const App = () => {
  return (
    <div>
      <h1>Siftly Gmail Assistant</h1>
      <p>Loading...</p>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}