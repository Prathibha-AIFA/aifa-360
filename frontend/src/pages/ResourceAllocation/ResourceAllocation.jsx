import { useSearchParams } from 'react-router-dom';
import ResourceAllocationManagement from './ResourceAllocationManagement';

const ResourceAllocation = () => {
  const [searchParams] = useSearchParams();
  const defaultTab = searchParams.get('tab') || 'all';

  return <ResourceAllocationManagement defaultTab={defaultTab} />;
};

export default ResourceAllocation;
