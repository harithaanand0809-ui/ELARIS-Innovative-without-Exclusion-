import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BplVerificationModal } from '../../components/bpl/BplVerificationModal';

export const BplApplicationWizardPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <BplVerificationModal
        isOpen={true}
        onClose={() => navigate('/student')}
      />
    </div>
  );
};

export default BplApplicationWizardPage;
