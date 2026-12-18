import { useNavigate } from 'react-router-dom';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Icon from '../ui/Icon.jsx';

/** Shown if a locked page is reached directly before any assessment exists. */
export default function LockedNotice({ title }) {
  const navigate = useNavigate();
  return (
    <Card className="p-10 text-center">
      <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/5 text-muted">
        <Icon name="lock" size={22} />
      </span>
      <h2 className="text-[18px] font-bold">{title} is locked</h2>
      <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
        This section reads directly from your assessment results. Complete one assessment and it opens with your own
        data.
      </p>
      <Button className="mt-6" onClick={() => navigate('/assessment')}>
        Start skill assessment
        <Icon name="arrow" size={15} />
      </Button>
    </Card>
  );
}
