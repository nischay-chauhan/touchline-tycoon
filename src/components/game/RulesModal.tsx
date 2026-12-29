import { useState } from 'react';
import { BookOpen, Compass, Lightbulb } from 'lucide-react';
import { Modal } from '../Modal';
import { ControlsLegendView } from '../guide/ControlsLegendView';
import { ExamplePlaysView } from '../guide/ExamplePlaysView';
import { QuickStartView } from '../guide/QuickStartView';

interface RulesModalProps {
  onClose: () => void;
  context?: 'setup' | 'match';
}

type GuideTab = 'rules' | 'examples' | 'controls';

export function RulesModal({ onClose, context = 'match' }: RulesModalProps) {
  const [tab, setTab] = useState<GuideTab>('rules');

  return (
    <Modal width={920} labelledBy="rules-title" onClose={onClose} className="modal--scroll" top>
      <div className="modal__header">
        <div className="market-head-row">
          <div>
            <div className="eyebrow">
              <BookOpen aria-hidden="true" className="inline-icon" /> Touchline Tycoon guide
            </div>
            <h2 id="rules-title" className="modal__title">
              Rules of the game
            </h2>
          </div>

          <div className="market-tabs" role="tablist" aria-label="Guide sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'rules'}
              className={`market-tab${tab === 'rules' ? ' is-active' : ''}`}
              onClick={() => setTab('rules')}
            >
              <BookOpen aria-hidden="true" /> Quick rules
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'examples'}
              className={`market-tab${tab === 'examples' ? ' is-active' : ''}`}
              onClick={() => setTab('examples')}
            >
              <Lightbulb aria-hidden="true" /> Example plays
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'controls'}
              className={`market-tab${tab === 'controls' ? ' is-active' : ''}`}
              onClick={() => setTab('controls')}
            >
              <Compass aria-hidden="true" /> Board &amp; keys
            </button>
          </div>
        </div>

        <p className="modal__subtitle">
          {tab === 'rules'
            ? 'Everything you need to know for kick-off: turn flow, leagues, stars, auctions, and smart CPU rivals.'
            : tab === 'examples'
              ? 'Real matchday scenarios with numbers so you can see winning lines before your first roll.'
              : 'Handy shortcuts and what every strip, pip, crown, and badge on the board means.'}
        </p>
      </div>

      <div className="modal__body rules-body">
        {tab === 'rules' && <QuickStartView />}
        {tab === 'examples' && <ExamplePlaysView />}
        {tab === 'controls' && <ControlsLegendView />}
      </div>

      <div className="modal__footer">
        <button type="button" className="btn btn--primary" onClick={onClose}>
          {context === 'setup' ? 'Back to setup' : 'Back to the match'}
        </button>
      </div>
    </Modal>
  );
}
