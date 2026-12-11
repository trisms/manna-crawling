<template>
  <panel>
    <panel-body>
      <div class="onnuri-page-content">
      <div class="row gx-2 pb-30px">
        <div class="col-lg-4 date-range-filter">
          <div class="d-flex align-items-center rounded-3 p-0">
            <VueDatePicker
                v-model="store.historySearchParams.startDate"
                format="yyyy-MM-dd"
                :auto-apply="true"
                :enable-time-picker="false"
                :max-date="today"
                placeholder="시작시간 (시작일)"
            />
            <span class="ms-1 me-1">~</span>
            <VueDatePicker
                v-model="store.historySearchParams.endDate"
                format="yyyy-MM-dd"
                :auto-apply="true"
                :enable-time-picker="false"
                :min-date="minimumEndDate"
                :max-date="today"
                placeholder="시작시간 (종료일)"
            />
          </div>
        </div>

        <SelectLabel
            v-model="store.historySearchParams.status"
            size="col-lg-2"
            icon="fas fa-lg fa-fw fa-circle-check"
            :options="statusOptions"
        />

        <div class="col-lg-6 d-flex justify-content-end">
          <div class="input-group">
            <div class="btn btn-white d-flex align-items-center w-100 p-0">
              <i class="fa-lg fa-fw fa fa-search ms-2 me-2 text-opacity-50"></i>
              <div class="input-group">
                <input
                    v-model="store.historySearchParams.fileName"
                    type="text"
                    class="form-control bg-light border-0"
                    placeholder="파일명을 입력해주세요."
                    @keypress.enter="search"
                />
                <button
                    type="button"
                    class="btn btn-sm btn-white border-0"
                    :disabled="store.historyLoading"
                    @click="search"
                >
                  <i
                      class="fa fa-fw ms-n1"
                      :class="store.historyLoading ? 'fa-spinner fa-spin' : 'fa-search'"
                  ></i>
                  {{ store.historyLoading ? '검색중' : '검색' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="list-toolbar">
        <div class="toolbar-left">
          <div class="fw-bold text-secondary toolbar-total">
            전체
            <span class="text-primary">{{ Number(store.historyTotalSize || 0).toLocaleString() }}</span>
            건
          </div>
          <span v-if="hasInProgress" class="auto-refresh-label">
            <i class="fa fa-spinner fa-spin me-1" aria-hidden="true"></i>
            처리 중 · 자동 새로고침
          </span>
        </div>

        <div class="toolbar-actions">
          <button
              type="button"
              class="btn btn-outline-secondary btn-sm toolbar-button"
              :disabled="store.historyLoading"
              @click="refresh"
          >
            <i class="fa fa-fw me-1" :class="store.historyLoading ? 'fa-spinner fa-spin' : 'fa-rotate'"></i>
            새로고침
          </button>
          <div class="segment-group">
            <button
                type="button"
                class="segment-button"
                :disabled="store.uploading"
                @click="openUpload"
            >
              <i
                  class="fa fa-fw me-1"
                  :class="store.uploading ? 'fa-spinner fa-spin' : 'fa-upload'"
              ></i>
              {{ store.uploading ? `업로드중 ${store.uploadProgress}%` : '온누리 가맹점 업로드' }}
            </button>
          </div>
        </div>

        <input
            ref="fileInput"
            type="file"
            accept=".xlsx,.xls"
            class="d-none"
            @change="uploadExcel"
        />
      </div>

      <hr />

      <OnnuriUploadHistoryList />
      </div>
    </panel-body>
  </panel>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import VueDatePicker from '@vuepic/vue-datepicker';
import '@vuepic/vue-datepicker/dist/main.css';
import OnnuriUploadHistoryList from '@/views/restaurant/components/onnuriUploadHistoryList.vue';
import { ONNURI_IN_PROGRESS_STATUSES, useOnnuriStore } from '@/stores/restaurant/useOnnuriStore';
import SelectLabel from '@/components/common/SelectLabel.vue';

const store = useOnnuriStore();
const fileInput = ref<HTMLInputElement | null>(null);
const today = new Date();
today.setHours(23, 59, 59, 999);
const minimumEndDate = computed(() => store.historySearchParams.startDate || undefined);
const statusOptions = [
  { label: '상태', value: '' },
  { label: '엑셀 읽는 중', value: 'READING' },
  { label: '데이터 적재중', value: 'LOADING' },
  { label: '매칭 중', value: 'MATCHING' },
  { label: '완료', value: 'DONE' },
  { label: '실패', value: 'FAILED' },
];
const hasInProgress = computed(() => store.historyList.some((item) =>
    ONNURI_IN_PROGRESS_STATUSES.includes(String(item.status ?? '').toUpperCase()),
));

const refresh = () => store.callUploadHistory(store.historyPage || 1);
const search = async () => {
  if (store.historyLoading) return;

  const startDate = store.historySearchParams.startDate;
  const endDate = store.historySearchParams.endDate;
  if ((startDate && !endDate) || (!startDate && endDate)) {
    window.$emitter.emit('warning', '시작시간 조회기간을 시작일과 종료일 모두 선택해주세요.');
    return;
  }
  if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
    window.$emitter.emit('warning', '시작일은 종료일보다 늦을 수 없습니다.');
    return;
  }

  await store.callUploadHistory(1);
};
const openUpload = () => {
  if (store.uploading) return;
  fileInput.value?.click();
};

const uploadExcel = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || store.uploading) return;

  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    window.$emitter.emit('warning', '엑셀 파일(.xlsx, .xls)만 업로드할 수 있습니다.');
    return;
  }

  const sizeMb = (file.size / 1024 / 1024).toFixed(1);
  const safeName = file.name.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
  window.$emitter.emit('confirm', {
    message: `온누리 전체 가맹점 파일을 업로드하시겠습니까?<br/>${safeName} (${sizeMb}MB)`,
    callback: async () => {
      const job = await store.uploadExcel(file);
      if (!job) return;
      window.$emitter.emit(
          'success',
          `업로드가 접수되었습니다. (작업번호 ${job.hisId}) 처리 상태는 업로드 내역에서 확인하세요.`,
      );
      await store.callUploadHistory(1);
    },
  });
};

onMounted(() => store.callUploadHistory(1));
</script>

<style scoped>
.onnuri-page-content {
  width: 100%;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  box-sizing: border-box;
}
.list-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  min-height: 35px;
}
.toolbar-total { white-space: nowrap; }
.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}
.toolbar-button {
  height: 33px;
  border-radius: 8px;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
}
.segment-group {
  display: inline-flex;
  align-items: stretch;
  overflow: hidden;
  border: 1px solid #d8dde5;
  border-radius: 8px;
  background: #f1f3f6;
}
.segment-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 33px;
  padding: 0 13px;

  border: 0;
  border-right: 1px solid #d0d5dd;

  background: #f1f3f6;

  color: #292d32;

  font-size: 12px;
  font-weight: 600;

  white-space: nowrap;

  transition:
      background-color 0.15s ease,
      color 0.15s ease;
}
.segment-button:last-child { border-right: 0; }
.segment-button:hover:not(:disabled) { background: #e0e4ea; }
.segment-button:active:not(:disabled) { background: #cdd3dc; }
.segment-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.auto-refresh-label {
  color: #2669aa;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
@media (max-width: 640px) {
  .list-toolbar { align-items: stretch; flex-direction: column; }
  .toolbar-actions { justify-content: flex-end; }
}
</style>
