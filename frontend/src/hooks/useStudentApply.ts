import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

export function useStudentApply() {
  const navigate = useNavigate();
  const { user } = useAuth();
  return (returnPath: string, openForm: () => void) => {
    if (!user) {
      navigate('/login?redirect=' + encodeURIComponent(returnPath));
      return;
    }
    if (user.role !== 'student') {
      toast.info('Applications are submitted from a student account.');
      return;
    }
    openForm();
  };
}
