import React from 'react';
import { DISEASE_DESCRIPTIONS } from '../../lib/diseaseDescriptions';

interface DiseaseDescriptionProps {
  diseaseLabel: string;
}

export default function DiseaseDescription({ diseaseLabel }: DiseaseDescriptionProps) {
  // Normalise label: lowercase + replace spaces with underscores
  const key = diseaseLabel.toLowerCase().replace(/\s+/g, '_');
  const description = DISEASE_DESCRIPTIONS[key];

  if (!description) {
    return (
      <p style={{ color: '#666', fontSize: 14, fontStyle: 'italic' }}>
        No description available for this condition.
      </p>
    );
  }

  return (
    <p style={{ color: '#444', fontSize: 15, lineHeight: 1.7, margin: 0 }}>
      {description}
    </p>
  );
}
