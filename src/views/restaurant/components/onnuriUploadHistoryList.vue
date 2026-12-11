<template>
  <div class="card border-0 history-list-container" :aria-busy="store.historyLoading">
    <div
        v-if="store.historyLoading"
        class="history-progress-track"
        role="progressbar"
        aria-label="온누리 업로드 내역 조회 중"
    >
      <div class="history-progress-indicator"></div>
    </div>

    <div v-if="store.historyLoading" class="history-loading-overlay" role="status" aria-live="polite">
      <div class="history-loading-content">
        <span class="spinner-border text-primary" aria-hidden="true"></span>
        <strong>조회 중입니다</strong>
        <span class="text-muted">온누리 업로드 내역을 불러오고 있습니다.</span>
      </div>
    </div>

    <div class="table-responsive mb-3">
      <table class="table table-hover table-panel text-nowrap align-middle mb-0 history-table">
        <thead>
        <tr>
          <th>작업번호</th>
          <th>업로드 파일명</th>
          <th class="text-end">파일 크기</th>
          <th>업로드 관리자</th>
          <th class="text-center">상태</th>
          <th
              v-for="col in COUNT_COLUMNS"
              :key="col.key"
              class="text-end count-head"
              :title="col.title"
          >
            <span class="count-dot" :class="col.tone" aria-hidden="true"></span>{{ col.label }}
          </th>
<!--          <th class="text-end" title="이번에 새로 매칭된 가맹점 수">신규 매칭</th>
          <th>빈 값 처리 컬럼</th>-->
          <th>실패 사유</th>
          <th class="text-center">시작 시각</th>
          <th class="text-center">종료 시각</th>
        </tr>
        </thead>

        <tbody>
        <tr v-if="!store.historyLoading && store.historyError">
          <td colspan="12" class="history-empty text-danger">{{ store.historyError }}</td>
        </tr>
        <tr v-else-if="!store.historyLoading && store.historyList.length === 0">
          <td colspan="12" class="history-empty">조회된 업로드 내역이 없습니다.</td>
        </tr>
        <tr
            v-for="(item, index) in store.historyList"
            :key="item.hisId ?? `${store.historyPage}-${index}`"
        >
          <td>{{ item.hisId ?? '-' }}</td>
          <td class="file-name" :title="item.fileName">{{ item.fileName ?? '-' }}</td>
          <td class="text-end">{{ item.fileSize ?? '-' }}</td>
          <td>{{ item.putUserId ?? '-' }}</td>
          <td class="text-center">
            <span class="status-badge" :class="statusInfo(item.status).className">
              <i class="fa fa-circle status-icon" aria-hidden="true"></i>
              {{ statusInfo(item.status).label }}
            </span>
          </td>
          <td
              v-for="col in COUNT_COLUMNS"
              :key="col.key"
              class="text-end count-cell"
          >
            <template v-if="countValue(item, col.key) !== null">
              <span
                  class="count-value"
                  :class="countValue(item, col.key) === 0 ? 'is-zero' : col.tone"
              >{{ countValue(item, col.key)!.toLocaleString() }}</span>
              <span class="count-unit">건</span>
            </template>
            <span v-else class="text-muted">-</span>
          </td>
<!--          <td class="text-end">{{ summaryCount(item, 'newMatchedCnt') }}</td>
          <td class="ellipsis-cell" :title="missingHeadersText(item)">
            {{ missingHeadersText(item) || '-' }}
          </td>-->
          <td class="ellipsis-cell" :title="failureReason(item)">
            <span :class="{ 'text-danger': failureReason(item) }">{{ failureReason(item) || '-' }}</span>
          </td>
          <td class="text-center">{{ formatDateTime(item.startedAt) }}</td>
          <td class="text-center">{{ formatDateTime(item.finishedAt) }}</td>
        </tr>
        </tbody>
      </table>
    </div>

    <Pagenation
        v-model="currentPage"
        :total="store.historyTotalSize"
        :per-page="store.historySize"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';
import Pagenation from '@/components/common/Pagenation.vue';
import {
  ONNURI_IN_PROGRESS_STATUSES,
  useOnnuriStore,
  type OnnuriUploadHistory,
} from '@/stores/restaurant/useOnnuriStore';

const store = useOnnuriStore();
const AUTO_REFRESH_MS = 5000;

const currentPage = computed({
  get: () => Math.max(1, Number(store.historyPage) || 1),
  set: (page: number) => {
    if (!store.historyLoading && page !== store.historyPage) void store.callUploadHistory(page);
  },
});

const isInProgress = (status: string) =>
    ONNURI_IN_PROGRESS_STATUSES.includes(String(status ?? '').toUpperCase());
const hasInProgress = computed(() => store.historyList.some((item) => isInProgress(item.status)));

let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const stopAutoRefresh = () => {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = null;
};
const scheduleAutoRefresh = () => {
  stopAutoRefresh();
  if (!hasInProgress.value) return;
  refreshTimer = setTimeout(async () => {
    refreshTimer = null;
    await store.callUploadHistory(currentPage.value, true);
    scheduleAutoRefresh();
  }, AUTO_REFRESH_MS);
};
watch(hasInProgress, scheduleAutoRefresh, { immediate: true });
onBeforeUnmount(stopAutoRefresh);

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  READING: { label: '엑셀 읽는 중', className: 'is-reading' },
  LOADING: { label: '데이터 적재중', className: 'is-loading' },
  MATCHING: { label: '매칭 중', className: 'is-matching' },
  DONE: { label: '완료', className: 'is-done' },
  FAILED: { label: '실패', className: 'is-failed' },
};
const statusInfo = (status: string) =>
    STATUS_MAP[String(status ?? '').toUpperCase()] ?? { label: status || '-', className: '' };

const isStatus = (item: OnnuriUploadHistory, status: string) =>
    String(item.status ?? '').toUpperCase() === status;
type CountKey = 'savedCnt' | 'newMatchedCnt' | 'updatedCnt' | 'existingMatchedCnt' | 'unmatchedCnt';
const COUNT_COLUMNS: { key: CountKey; label: string; title: string; tone: string }[] = [
  { key: 'savedCnt', label: '적재 건수', title: '엑셀 데이터 적재 건수', tone: 'tone-saved' },
  { key: 'newMatchedCnt', label: '신규매칭', title: '신규매칭 건수', tone: 'tone-new' },
  { key: 'updatedCnt', label: '정보변경', title: '정보변경 건수', tone: 'tone-updated' },
  { key: 'existingMatchedCnt', label: '기존매칭', title: '기존매칭 건수', tone: 'tone-existing' },
  { key: 'unmatchedCnt', label: '비매칭', title: '비매칭 건수 (적재 - 신규매칭 - 정보변경 - 기존매칭)', tone: 'tone-unmatched' },
];

const countValue = (item: OnnuriUploadHistory, key: CountKey): number | null => {
  if (!isStatus(item, 'DONE') || !item.summary) return null;
  const n = (v: unknown) => Number(v ?? 0);
  if (key === 'unmatchedCnt') {
    const { savedCnt, updatedCnt, newMatchedCnt, existingMatchedCnt } = item.summary;
    return n(savedCnt) - (n(updatedCnt) + n(newMatchedCnt) + n(existingMatchedCnt));
  }
  const value = item.summary[key];
  return value === null || value === undefined ? null : Number(value);
};
const missingHeadersText = (item: OnnuriUploadHistory) => item.missingHeaders?.join(', ') ?? '';
const failureReason = (item: OnnuriUploadHistory) => isStatus(item, 'FAILED') ? (item.error ?? '') : '';
const formatDateTime = (value?: string | null) =>
    value ? String(value).replace('T', ' ').replace(/\.\d+.*$/, '').slice(0, 19) : '-';
</script>

<style scoped>
.history-list-container {
  position: relative;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  min-height: 230px;
  overflow: hidden;
}
.table-responsive {
  width: 100%;
  min-width: 0;
  max-width: 100%;
}
.history-table {
  width: 100%;
  min-width: 1400px;
}
.history-table th,
.history-table td { vertical-align: middle; }
.history-table tbody tr { height: 50px; }
.file-name {
  min-width: 260px;
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ellipsis-cell {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.history-empty {
  height: 220px !important;
  color: #6c757d;
  text-align: center;
}
.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 76px;
  padding: 5px 8px;
  border: 1px solid #d8dde5;
  border-radius: 6px;
  color: #697386;
  background: #f7f8fa;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.status-icon { font-size: 9px; }
.status-badge.is-reading { color: #d97706; background: #fff9ed; border-color: #f3bd64; }
.status-badge.is-loading { color: #2474b5; background: #eff7ff; border-color: #b9d9f5; }
.status-badge.is-matching { color: #6554c0; background: #f4f1ff; border-color: #d4ccfa; }
.status-badge.is-done { color: #21834a; background: #eefaf2; border-color: #bce3ca; }
.status-badge.is-failed { color: #d63c35; background: #fff2f1; border-color: #f2c3bf; }
.history-progress-track {
  position: absolute;
  inset: 0 0 auto;
  z-index: 12;
  height: 4px;
  overflow: hidden;
  background: rgba(52, 143, 226, 0.14);
}
.history-progress-indicator {
  position: absolute;
  width: 35%;
  height: 100%;
  border-radius: 4px;
  background: #348fe2;
  animation: history-progress 1.25s ease-in-out infinite;
}
@keyframes history-progress {
  from { left: -35%; }
  to { left: 100%; }
}
.history-loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 11;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(2px);
}
.history-loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 22px;
  font-size: 14px;
  text-align: center;
}
.history-loading-content .text-muted { font-size: 12px; }
.count-head { white-space: nowrap; }
.count-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  vertical-align: middle;
  background: currentColor;
}
.count-cell { font-variant-numeric: tabular-nums; }
.count-value {
  font-size: 14px;
  font-weight: 700;
}
.count-unit {
  margin-left: 3px;
  color: #8a94a6;
  font-size: 12px;
}
.count-value.is-zero { color: #b5bcc8; font-weight: 500; }
.tone-saved { color: #2d353c; }
.tone-new { color: #1f6fd1; }
.tone-updated { color: #c27803; }
.tone-existing { color: #21834a; }
.tone-unmatched { color: #d63c35; }
.count-dot.tone-saved { color: #6c757d; }
</style>
