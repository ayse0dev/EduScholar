import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

export function useStudentApply() {
  const navigate = useNavigate();
  const { user } = useAuth();
  return (path: string) => {
    if (!user) {
      navigate('/login?redirect=' + encodeURIComponent(path));
      return;
    }
    if (user.role !== 'student') {
      toast.info('Applications are submitted from a student account.');
      return;
    }
    navigate(path);
  };
}
