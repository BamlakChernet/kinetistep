import { Info } from 'lucide-react';
import Header from '../../components/layout/Header';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import TileListPanel from '../../components/tiles/TileListPanel';
import useApi from '../../hooks/useApi';
import { getTiles, DEFAULT_DEVICE_ID } from '../../services/dashboardService';
import './AdminTiles.css';

const AdminTiles = () => {
  const tiles = useApi(getTiles, []);

  if (tiles.loading) return <LoadingSpinner fullPage text="Loading tiles…" />;

  if (tiles.error && !tiles.empty) {
    return (
      <div className="admin-tiles">
        <Header title="Tiles" subtitle="Connected tile devices" />
        <div className="page-content page-enter">
          <ErrorState error={tiles.error} onRetry={tiles.refetch} />
        </div>
      </div>
    );
  }

  const list = tiles.data?.tiles ?? [];

  if (tiles.empty || list.length === 0) {
    return (
      <div className="admin-tiles">
        <Header title="Tiles" subtitle="Connected tile devices" onRefresh={tiles.refetch} />
        <div className="page-content page-enter">
          <EmptyState
            title="No tiles reporting yet"
            hint="The backend has not received any readings yet. A tile appears here automatically once it sends readings to /api/readings."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="admin-tiles">
      <Header
        title="Tiles"
        subtitle="Connected tile devices · single-tile prototype"
      />

      <div className="page-content page-enter">
        <div className="scope-note">
          <Info size={14} />
          <p>
            Tile management reflects the KinetiStep prototype scope ({DEFAULT_DEVICE_ID}).
            Registration, editing and deletion are not supported by the current backend, so no such
            actions are offered here.
          </p>
        </div>

        <TileListPanel tiles={list} />
      </div>
    </div>
  );
};

export default AdminTiles;
