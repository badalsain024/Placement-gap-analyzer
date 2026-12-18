import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';

export default function AuthShell({ title, sub, children, footer }) {
  const navigate = useNavigate();
  return (
    <div className="grid-bg min-h-screen">
      <div className="mx-auto flex max-w-md flex-col justify-center px-5 py-14">
        <button
          onClick={() => navigate('/')}
          className="mb-8 flex items-center gap-2.5 self-start text-muted hover:text-ink"
        >
          <Icon name="back" size={16} />
          <span className="text-[13px] font-semibold">Back to home</span>
        </button>
        <Card className="rise p-7">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/15 text-brand">
              <Icon name="logo" size={19} />
            </span>
            <span className="text-[13px] font-bold text-muted">Placement &amp; Skill Gap Analyzer</span>
          </div>
          <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-[13.5px] text-muted">{sub}</p>
          <div className="mt-6 space-y-4">{children}</div>
        </Card>
        <div className="mt-5 text-center text-[13px] text-muted">{footer}</div>
      </div>
    </div>
  );
}
