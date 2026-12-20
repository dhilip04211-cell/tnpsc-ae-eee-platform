import React from 'react';

export default function DiagramRenderer({ diagram }) {
  if (!diagram) return null;

  if (diagram.svg) {
    return (
      <figure className="topic-diagram-card">
        <div className="topic-diagram-title">{diagram.title}</div>
        <div className="topic-diagram-svg" dangerouslySetInnerHTML={{ __html: diagram.svg }} />
        {diagram.caption && <figcaption className="topic-diagram-caption">{diagram.caption}</figcaption>}
      </figure>
    );
  }

  // Fallback schematic flow / structured block diagram
  if (Array.isArray(diagram.blocks) && diagram.blocks.length > 0) {
    return (
      <figure className="topic-diagram-card">
        <div className="topic-diagram-title">{diagram.title}</div>
        <div className="block-flow-diagram">
          {diagram.blocks.map((b, i) => (
            <React.Fragment key={i}>
              <div className="flow-node">
                <div className="flow-node-title">{b.label}</div>
                {b.detail && <div className="flow-node-detail">{b.detail}</div>}
              </div>
              {i < diagram.blocks.length - 1 && <div className="flow-arrow">→</div>}
            </React.Fragment>
          ))}
        </div>
        {diagram.caption && <figcaption className="topic-diagram-caption">{diagram.caption}</figcaption>}
      </figure>
    );
  }

  return null;
}
