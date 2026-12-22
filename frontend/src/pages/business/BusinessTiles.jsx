import { Info } from 'lucide-react';
import Header from '../../components/layout/Header';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import TileListPanel from '../../components/tiles/TileListPanel';
import useApi from '../../hooks/useApi';
import { getTiles, DEFAULT_DEVICE_ID } from '../../services/dashboardService';
import './BusinessTiles.css';

const BusinessTiles = () => {
  const tiles = useApi(getTiles, []);

  if (tiles.loading) return <LoadingSpinner fullPage text="Loading tiles…" />;

  if (tiles.error && !tiles.empty) {
    return (
      <div className="business-tiles">
        <Header title="My Tiles" subtitle="Tile devices reporting to the platform" />
        <div className="page-content page-enter">
          <ErrorState error={tiles.error} onRetry={tiles.refetch} />
        </div>
      </div>
    );
  }

  const list = tiles.data?.tiles ?? [];

  if (tiles.empty || list.length === 0) {
    return (
      <div className="business-tiles">
        <Header title="My Tiles" subtitle="Tile devices reporting to the platform" onRefresh={tiles.refetch} />
        <div className="page-content page-enter">
          <EmptyState
            title="No tiles reporting yet"
            hint="The backend has not received any readings yet. A tile appears here automatically once it sends readings to the platform."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="business-tiles">
      <Header
        title="My Tiles"
        subtitle="Tile devices reporting to the platform · single-tile prototype"
      />

      <div className="page-content page-enter">
        <div className="scope-note">
          <Info size={14} />
          <p>
            The platform currently operates one tile prototype. Business accounts are used for login
            and report purchases, but per-client tile assignment is not implemented yet — tiles shown
            here are the devices reporting to KinetiStep.
          </p>
        </div>

        <TileListPanel tiles={list} />
      </div>
    </div>
  );
};

export default BusinessTiles;
