<template>
  <div v-if="visible" class="modal-backdrop">
    <div class="modal-window" style="width: 80%;">
      <div class="modal-body">
        <div class="list-group list-group-flush rounded-bottom overflow-hidden panel-body p-0">
          <div class="list-group-item d-flex border-top-0">
            <div class="flex-fill border-bottom history-content">
              <div class="d-flex align-items-center justify-content-between" style="padding-bottom: 20px">
                <div class="fs-14px lh-12 mb-2px fw-bold text-dark">
                  온누리 가맹점 업로드 내역
                  <span v-if="hasInProgress" class="auto-refresh-badge">
                    <i class="fa fa-spinner fa-spin me-1" aria-hidden="true"></i>처리 중 · 자동 새로고침
                  </span>
                </div>
                <button
                    type="button"
                    class="btn btn-sm btn-white"
                    :disabled="store.historyLoading"
                    @click="refresh"
                >
                  <i class="fa fa-fw" :class="store.historyLoading ? 'fa-spinner fa-spin' : 'fa-rotate'"></i>
                  새로고침
                </button>
              </div>

              <hr class="mb-10px bg-gray-600" />

              <div class="table-shell">
                <div class="list-head">
                  <div class="row-flex">
                    <span class="col col-no">작업번호</span>
                    <span class="col col-file">업로드 파일명</span>
                    <span class="col col-size">파일 크기</span>
                    <span class="col col-user">업로드 관리자</span>
                    <span class="col col-status">상태</span>
                    <span class="col col-cnt" title="엑셀 데이터 적재 건수">적재 건수</span>
                    <span class="col col-cnt" title="이미 매칭돼 있던 가맹점 중 온누리 정보 갱신 건수">정보 갱신</span>
                    <span class="col col-cnt" title="이번에 새로 매칭된 가맹점 수">신규 매칭</span>
                    <span class="col col-msg" title="엑셀에 없어 빈 값으로 채운 컬럼">빈 값 처리 컬럼</span>
                    <span class="col col-msg">실패 사유</span>
                    <span class="col col-date">시작 시각</span>
                    <span class="col col-date">종료 시각</span>
                  </div>
                </div>

                <div class="table-body" :aria-busy="store.historyLoading">
                  <div
                      v-if="store.historyLoading"
                      class="history-loading-overlay"
                      role="status"
                      aria-live="polite"
                  >
                    <i class="fa fa-spinner fa-spin me-2" aria-hidden="true"></i>
                    조회 중입니다.
                  </div>
                  <div v-if="!store.historyLoading && store.historyError" class="history-status text-danger">
                    {{ store.historyError }}
                  </div>
                  <div v-else-if="!store.historyLoading && store.historyList.length === 0" class="history-status">
                    조회된 업로드 내역이 없습니다.
                  </div>

                  <template v-if="store.historyList.length > 0">
                    <div
                        v-for="(item, index) in store.historyList"
                        :key="item.hisId ?? `${store.historyPage}-${index}`"
                        class="row-item"
                    >
                      <div class="row-flex">
                        <span class="col col-no">{{ item.hisId ?? '' }}</span>
                        <span class="col col-file" :title="item.fileName">{{ item.fileName ?? '' }}</span>
                        <span class="col col-size">{{ item.fileSize ?? '' }}</span>
                        <span class="col col-user">{{ item.putUserId ?? '' }}</span>
                        <span class="col col-status">
                          <span class="status-badge" :class="statusInfo(item.status).cls">
                            <i v-if="isInProgress(item.status)" class="fa fa-spinner fa-spin me-1" aria-hidden="true"></i>
                            {{ statusInfo(item.status).label }}
                          </span>
                        </span>
                        <!-- summary: 매칭 결과 요약 (DONE 일 때) -->
                        <span class="col col-cnt">{{ summaryCnt(item, 'savedCnt') }}</span>
                        <span class="col col-cnt">{{ summaryCnt(item, 'updatedCnt') }}</span>
                        <span class="col col-cnt">{{ summaryCnt(item, 'newMatchedCnt') }}</span>
                        <!-- missingHeaders: 엑셀에 없어 빈 값으로 채운 컬럼 -->
                        <span class="col col-msg" :title="missingHeadersText(item)">
                          <span v-if="item.missingHeaders?.length" class="text-warning">{{ missingHeadersText(item) }}</span>
                          <template v-else>-</template>
                        </span>
                        <!-- error: 실패 사유 (FAILED 일 때) -->
                        <span class="col col-msg" :title="failReason(item)">
                          <span v-if="failReason(item)" class="text-danger">{{ failReason(item) }}</span>
                          <template v-else>-</template>
                        </span>
                        <span class="col col-date">{{ formatDateTime(item.startedAt) }}</span>
                        <span class="col col-date">{{ formatDateTime(item.finishedAt) }}</span>
                      </div>
                    </div>
                  </template>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

      <footer class="history-bottom-bar" aria-label="업로드 내역 탐색">
        <div class="history-summary" aria-live="polite">
          <span class="history-count-label">전체</span>
          <strong class="history-total-count">{{ Number(store.historyTotalSize || 0).toLocaleString() }}</strong>
          <span class="history-count-unit">건</span>
          <span class="history-summary-divider" aria-hidden="true"></span>
          <span class="history-range">{{ pageStart.toLocaleString() }}–{{ pageEnd.toLocaleString() }}건 표시</span>
        </div>

        <nav class="history-page-nav" aria-label="업로드 내역 페이지 이동">
          <button type="button" class="history-page-button history-page-arrow" title="첫 페이지" aria-label="첫 페이지"
                  :disabled="store.historyLoading || currentPage <= 1" @click="movePage(1)">«</button>
          <button type="button" class="history-page-button history-page-arrow" title="이전 페이지" aria-label="이전 페이지"
                  :disabled="store.historyLoading || currentPage <= 1" @click="movePage(currentPage - 1)">‹</button>
          <span class="history-nav-separator" aria-hidden="true"></span>
          <button
              v-for="page in visiblePages"
              :key="page"
              type="button"
              class="history-page-button history-page-number"
              :class="{ 'is-active': page === currentPage }"
              :aria-current="page === currentPage ? 'page' : undefined"
              :disabled="store.historyLoading"
              @click="movePage(page)"
          >{{ page }}</button>
          <span class="history-nav-separator" aria-hidden="true"></span>
          <button type="button" class="history-page-button history-page-arrow" title="다음 페이지" aria-label="다음 페이지"
                  :disabled="store.historyLoading || currentPage >= totalPages" @click="movePage(currentPage + 1)">›</button>
          <button type="button" class="history-page-button history-page-arrow" title="마지막 페이지" aria-label="마지막 페이지"
                  :disabled="store.historyLoading || currentPage >= totalPages" @click="movePage(totalPages)">»</button>
        </nav>

        <div class="history-actions">
          <span class="history-page-indicator">{{ currentPage.toLocaleString() }} <span>/</span> {{ totalPages.toLocaleString() }}</span>
          <div class="history-page-jump">
            <label for="onnuri-history-page-input">바로 이동</label>
            <input
                id="onnuri-history-page-input"
                v-model="jumpPage"
                type="number"
                inputmode="numeric"
                min="1"
                :max="totalPages"
                class="history-page-input"
                :disabled="store.historyLoading"
                @keyup.enter="goToPage"
            />
            <button type="button" class="history-jump-button" :disabled="store.historyLoading" @click="goToPage">이동</button>
          </div>
          <span class="history-action-divider" aria-hidden="true"></span>
          <button type="button" class="history-close" @click="$emit('close')">닫기</button>
        </div>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import {
  ONNURI_IN_PROGRESS_STATUSES,
  useOnnuriStore,
  type OnnuriUploadHistory,
} from '@/stores/restaurant/useOnnuriStore';

const props = defineProps({
  visible: Boolean,
});

defineEmits(['close']);

const store = useOnnuriStore();

const AUTO_REFRESH_MS = 5000;

const totalPages = computed(() => Math.max(
    1,
    Number(store.historyTotalPages) || 0,
    Math.ceil(Number(store.historyTotalSize || 0) / Math.max(1, Number(store.historySize) || 10)),
));
const currentPage = computed(() => Math.max(1, Number(store.historyPage) || 1));
const pageStart = computed(() =>
    store.historyList.length > 0 ? (currentPage.value - 1) * store.historySize + 1 : 0
);
const pageEnd = computed(() =>
    store.historyList.length > 0
        ? Math.min(store.historyTotalSize, pageStart.value + store.historyList.length - 1)
        : 0
);

const jumpPage = ref('1');
watch(currentPage, (page) => { jumpPage.value = String(page); }, { immediate: true });

const visiblePages = computed(() => {
  const count = totalPages.value;
  const start = Math.max(1, Math.min(currentPage.value - 2, count - 4));
  return Array.from({ length: Math.min(5, count - start + 1) }, (_, index) => start + index);
});

const refresh = async () => {
  await store.callUploadHistory(currentPage.value);
};

const movePage = async (page: number) => {
  if (store.historyLoading) return;
  if (!Number.isInteger(page) || page < 1 || page > totalPages.value) return;
  if (page === currentPage.value) return;
  await store.callUploadHistory(page);
};

const goToPage = async () => {
  const page = Number(jumpPage.value);
  if (!Number.isInteger(page) || page < 1 || page > totalPages.value) {
    window.$emitter.emit('warning', `1부터 ${totalPages.value.toLocaleString()}까지의 페이지를 입력해주세요.`);
    return;
  }
  await movePage(page);
};


/* ---------- 처리 중인 업로드가 있으면 자동 새로고침 ---------- */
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
  if (!props.visible || !hasInProgress.value) return;
  refreshTimer = setTimeout(async () => {
    refreshTimer = null;
    if (!props.visible) return;
    await store.callUploadHistory(currentPage.value, true);
    scheduleAutoRefresh();
  }, AUTO_REFRESH_MS);
};
watch([() => props.visible, hasInProgress], scheduleAutoRefresh, { immediate: true });
onBeforeUnmount(stopAutoRefresh);

/* ---------- 표시 포맷 ---------- */
/** status: READING 엑셀 읽는 중 / LOADING 엑셀 데이터 적재중 / MATCHING 매칭 중 / DONE 완료 / FAILED 실패 */
const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  READING: { label: '엑셀 읽는 중', cls: 'is-progress' },
  LOADING: { label: '데이터 적재중', cls: 'is-progress' },
  MATCHING: { label: '매칭 중', cls: 'is-progress' },
  DONE: { label: '완료', cls: 'is-success' },
  FAILED: { label: '실패', cls: 'is-fail' },
};
const statusInfo = (status: string) =>
    STATUS_MAP[String(status ?? '').toUpperCase()] ?? { label: status ?? '', cls: '' };

const isStatus = (item: OnnuriUploadHistory, status: string) =>
    String(item.status ?? '').toUpperCase() === status;

/** 매칭 결과 요약은 DONE 일 때만 표시 */
const summaryCnt = (item: OnnuriUploadHistory, key: 'savedCnt' | 'updatedCnt' | 'newMatchedCnt') => {
  const value = isStatus(item, 'DONE') ? item.summary?.[key] : null;
  return value === null || value === undefined ? '-' : `${Number(value).toLocaleString()}건`;
};

const missingHeadersText = (item: OnnuriUploadHistory) =>
    item.missingHeaders?.length ? item.missingHeaders.join(', ') : '';

/** 실패 사유는 FAILED 일 때만 표시 */
const failReason = (item: OnnuriUploadHistory) =>
    isStatus(item, 'FAILED') ? (item.error ?? '') : '';

function formatDateTime(value?: string | null) {
  if (!value) return '-';
  return String(value).replace('T', ' ').replace(/\.\d+.*$/, '').slice(0, 19);
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1050;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  justify-content: center;
  align-items: center;
}
.modal-window {
  background: #fff;
  width: 900px;
  max-width: 98vw;
  height: min(680px, calc(100dvh - 40px));
  max-height: 95vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}
.modal-footer {
  padding: 12px 15px;
  border-top: 1px solid #e5e7eb;
  background: #fff;
  flex: 0 0 auto;
}
.modal-body {
  padding: 15px;
  min-height: 0;
  overflow-y: auto;
  flex: 1 1 auto;
}
.history-content { min-width: 0; }

/* 기존 표 스타일 및 컬럼 너비 유지 */
/* 헤더+본문을 하나의 스크롤 영역으로 묶어 가로/세로 스크롤 시 열이 항상 일치하도록 함 */
.table-shell {
  position: relative;
  height: 436px; /* 헤더 + 본문 400px, 건수와 관계없이 고정 */
  border-radius: 8px;
  overflow: auto;
  container-type: inline-size; /* 안내 문구를 보이는 영역 기준(100cqw)으로 가운데 정렬 */
}
.list-head,
.table-body {
  min-width: 1480px; /* .row-flex와 동일 — 행 구분선이 표 끝까지 이어지도록 */
}
.list-head {
  position: sticky;
  top: 0;
  z-index: 30;
  background: #fff;
  border-bottom: 1px solid #e5e5e5;
  font-weight: 700;
  font-size: 12px;
}
.table-body {
  /* 스크롤은 .table-shell이 담당 (여기서 overflow를 주면 헤더와 따로 가로 스크롤됨) */
  position: relative;
  min-height: 400px;
}
.history-loading-overlay {
  /* 가로 스크롤 위치와 관계없이 보이는 영역을 덮도록 sticky + 음수 마진(행 위에 겹침) */
  position: sticky;
  top: 36px;
  left: 0;
  width: 100cqw;
  height: 400px;
  margin-bottom: -400px;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #344054;
  font-size: 13px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.76);
}
.row-item { border-bottom: 1px solid rgba(0, 0, 0, 0.04); }
.row-item:hover { background: rgba(0, 0, 0, 0.02); }
.col {
  padding: 6px 10px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.icon-col {
  flex: 0 0 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: 6px;
  padding-right: 6px;
}
/* 헤더와 모든 행이 동일한 열 폭을 공유하도록 grid로 고정 (내용 길이에 따라 칸이 밀리지 않음) */
.row-flex {
  display: grid;
  grid-template-columns:
    76px                    /* 작업번호 */
    minmax(280px, 2fr)      /* 업로드 파일명 */
    84px                    /* 파일 크기 */
    110px                   /* 업로드 관리자 */
    124px                   /* 상태 */
    92px 92px 92px          /* 적재 건수 / 정보 갱신 / 신규 매칭 */
    minmax(150px, 1fr)      /* 빈 값 처리 컬럼 */
    minmax(180px, 1.2fr)    /* 실패 사유 */
    156px 156px;            /* 시작 시각 / 종료 시각 */
  align-items: center;
  width: 100%;
  min-width: 1480px;
  min-height: 34px;
}
.row-flex > .col { min-width: 0; }
.col-no { text-align: center; }
.col-size { text-align: right; font-variant-numeric: tabular-nums; }
.col-status { text-align: center; }
.col-cnt { text-align: right; font-variant-numeric: tabular-nums; }
.col-date { text-align: center; font-variant-numeric: tabular-nums; }

.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 700;
  background: #eef1f5;
  color: #4b5565;
}
.status-badge.is-progress { background: #e7f1fc; color: #2669aa; }
.status-badge.is-success { background: #e6f6ec; color: #1f7a42; }
.status-badge.is-fail { background: #fdecec; color: #b42318; }
.auto-refresh-badge {
  margin-left: 10px;
  font-size: 11px;
  font-weight: 600;
  color: #2669aa;
}

.history-status {
  position: sticky;
  left: 0;
  width: 100cqw;
  box-sizing: border-box;
  text-align: center;
  color: #6c757d;
  padding: 35px 12px;
  font-size: 13px;
}

/* 정돈된 단일 하단 툴바. 페이지 전환 시 높이는 변경되지 않습니다. */
.history-bottom-bar {
  display: grid;
  grid-template-columns: minmax(225px, 1fr) auto minmax(300px, 1fr);
  align-items: center;
  column-gap: 18px;
  row-gap: 10px;
  flex: 0 0 auto;
  min-height: 72px;
  padding: 12px 20px;
  background: #ffffff;
  border-top: 1px solid #e8edf2;
  box-sizing: border-box;
}
.history-summary {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
  white-space: nowrap;
  color: #667085;
  font-size: 12px;
}
.history-count-label, .history-count-unit { font-weight: 500; }
.history-total-count { color: #2582d8; font-size: 15px; font-weight: 750; font-variant-numeric: tabular-nums; }
.history-summary-divider { width: 1px; height: 12px; margin: 0 9px; background: #dce3eb; }
.history-range { color: #8993a5; }
.history-page-nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 4px;
  border: 1px solid #e9eef4;
  border-radius: 10px;
  background: #f6f8fb;
  width: max-content;
  white-space: nowrap;
}
.history-page-button {
  border: 0;
  border-radius: 7px;
  width: 33px;
  height: 33px;
  padding: 0;
  background: transparent;
  color: #526075;
  font-size: 13px;
  font-weight: 650;
  line-height: 1;
  cursor: pointer;
  transition: background-color .12s ease, color .12s ease;
  font-variant-numeric: tabular-nums;
}
.history-page-arrow { font-size: 20px; font-weight: 400; color: #6b778a; padding-bottom: 2px; }
.history-page-button:hover:not(:disabled):not(.is-active) { background: #e7eef7; color: #2669aa; }
.history-page-button.is-active { background: #348fe2; color: #fff; box-shadow: 0 2px 5px rgba(52,143,226,.16); }
.history-page-button:disabled { color: #c1c9d3; cursor: default; opacity: 1; }
.history-page-button.is-active:disabled { color: #fff; }
.history-page-button:focus-visible,
.history-page-input:focus-visible,
.history-jump-button:focus-visible,
.history-close:focus-visible { outline: 2px solid #348fe2; outline-offset: 2px; }
.history-nav-separator { width: 1px; height: 18px; margin: 0 3px; background: #dfe6ee; }
.history-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  min-width: 0;
  white-space: nowrap;
}
.history-page-indicator { color: #68768a; font-size: 12px; font-variant-numeric: tabular-nums; }
.history-page-indicator > span { color: #b0b9c5; padding: 0 4px; }
.history-page-jump { display: inline-flex; align-items: center; gap: 6px; }
.history-page-jump label { color: #69778b; font-size: 12px; white-space: nowrap; }
.history-page-input {
  width: 61px;
  height: 33px;
  padding: 0 6px;
  border: 1px solid #dce3eb;
  border-radius: 7px;
  background: #fff;
  color: #344054;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  box-sizing: border-box;
  font-variant-numeric: tabular-nums;
  appearance: textfield;
  -moz-appearance: textfield;
}
.history-page-input::-webkit-outer-spin-button,
.history-page-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.history-page-input:disabled { background: #f7f9fb; }
.history-jump-button {
  height: 33px;
  padding: 0 10px;
  border: 1px solid #cbd8e6;
  border-radius: 7px;
  background: #fff;
  color: #476075;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.history-jump-button:hover:not(:disabled) { background: #eff6ff; border-color: #8fbce8; color: #216bb0; }
.history-jump-button:disabled { opacity: .5; cursor: default; }
.history-action-divider { height: 23px; width: 1px; background: #e3e8ef; }
.history-close {
  min-width: 58px;
  height: 35px;
  padding: 0 13px;
  border: 1px solid #dce3ea;
  border-radius: 7px;
  background: #f5f7fa;
  color: #4b5565;
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
}
.history-close:hover { background: #e9edf2; }

/* 표 10행을 400px 높이에 균형 있게 채워 하단 공백을 줄입니다. */
.table-body .row-flex { min-height: 39px; height: auto; }

/* 파일명은 잘리지 않고 전체 표시 (길면 칸 안에서 줄바꿈) */
.col.col-file {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
  word-break: break-all;
  line-height: 1.4;
}

@media (max-width: 1280px) {
  .history-bottom-bar { grid-template-columns: 1fr auto; padding: 12px 16px; }
  .history-page-nav { grid-column: 1 / -1; grid-row: 2; justify-self: center; }
  .history-actions { grid-column: 2; grid-row: 1; }
  .history-summary { grid-column: 1; grid-row: 1; }
}
@media (max-width: 760px) {
  .modal-window { width: min(98vw, 900px) !important; }
  .history-bottom-bar { grid-template-columns: 1fr; row-gap: 12px; }
  .history-summary { grid-column: 1; grid-row: 1; justify-content: center; flex-wrap: wrap; }
  .history-page-nav { grid-column: 1; grid-row: 2; justify-self: center; }
  .history-actions { grid-column: 1; grid-row: 3; justify-content: center; gap: 10px; }
  .history-page-nav .history-page-button { width: 31px; height: 32px; }
}
@media (max-width: 430px) {
  .history-page-jump label, .history-page-indicator { display: none; }
  .history-summary-divider { margin: 0 5px; }
  .history-actions { justify-content: space-between; }
}
</style>
