<template>
  <panel>
    <panel-body>
      <!-- 검색 및 필터 영역 -->
      <div class="row gx-2 pb-30px">
        <!-- 날짜 -->
        <div class="col-lg-2 d-lg-block d-none date-range-filter">
          <div class="d-flex align-items-center rounded-3 p-0">
            <VueDatePicker
                v-model="store.searchParams.startDate"
                format="yyyy-MM-dd"
                :auto-apply="true"
                :enable-time-picker="false"
                :max-date="today"
                placeholder="DB생성기간 (시작일)"
            />

            <span class="ms-1 me-1">~</span>

            <VueDatePicker
                v-model="store.searchParams.endDate"
                format="yyyy-MM-dd"
                :auto-apply="true"
                :enable-time-picker="false"
                :min-date="minSearchEndDate"
                :max-date="maxSearchEndDate"
                placeholder="DB생성기간 (종료일)"
            />
          </div>
        </div>

        <SelectLabel
            size="col-lg-1"
            icon="far fa-lg fa-map"
            v-model="store.searchParams.sidoCode"
            :options="store.sidoList"
        />

        <SelectLabel
            size="col-lg-2"
            icon="far fa-lg fa-map"
            v-model="store.searchParams.sigunCode"
            :options="filteredSigunList"
            :disabled="!store.searchParams.sidoCode"
        />

        <SelectLabel
            size="col-lg-1"
            icon="fas fa-lg fa-fw fa-mobile-screen-button"
            v-model="store.searchParams.appType"
            :options="[
            { label: '주문앱', value: '' },
            { label: '배민', value: '1' },
            { label: '쿠팡', value: '2' },
            { label: '요기요', value: '3' },
          ]"
        />

        <SelectLabel
            size="col-lg-1"
            icon="fas fa-lg fa-fw fa-database"
            v-model="store.searchParams.dataStatus"
            :options="[
            { label: 'DB등록여부', value: '' },
            { label: '미등록', value: '1' },
            { label: '등록완료', value: '2' },
            { label: '진행중', value: '3' },
            { label: '등록실패', value: '4' },
          ]"
        />


        <!-- 지역화폐 존재여부 -->
        <SelectLabel
            size="col-lg-1"
            icon="fas fa-lg fa-fw fa-wallet"
            v-model="store.searchParams.currencyYn"
            :options="[
              { label: '지역화폐', value: '' },
              { label: '있음', value: 'Y' },
              { label: '없음', value: 'N' },
            ]"
        />

        <!-- 온누리 가맹점 여부 -->
        <SelectLabel
            size="col-lg-1"
            icon="fas fa-lg fa-fw fa-store"
            v-model="store.searchParams.onrYn"
            :options="[
              { label: '온누리', value: '' },
              { label: '가맹점', value: 'Y' },
              { label: '비가맹점', value: 'N' },
            ]"
        />

        <!-- 검색 -->
        <div class="col-lg-3 d-flex justify-content-end">
          <div class="input-group">
            <select
                class="form-select"
                v-model="store.searchParams.searchType"
            >
              <option value="">전체</option>
              <option value="bizName">사업자상호</option>
              <option value="bizNum">사업자번호</option>
              <option value="stName">등록상호</option>
              <option value="stCode">가맹점코드</option>
            </select>

            <div class="btn btn-white d-flex align-items-center w-75 p-0">
              <i class="fa-lg fa-fw fa fa-search ms-2 me-2 text-opacity-50"></i>

              <div class="input-group">
                <input
                    type="text"
                    class="form-control bg-light border-0"
                    v-model="store.searchParams.keyword"
                    placeholder="검색어를 입력해주세요."
                    @keypress.enter="search"
                />

                <button
                    type="button"
                    class="btn btn-sm btn-white border-0"
                    :disabled="searching"
                    @click="search"
                >
                  <i
                      class="fa fa-fw ms-n1"
                      :class="searching ? 'fa-spinner fa-spin' : 'fa-search'"
                  ></i>
                  {{ searching ? '검색중' : '검색' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 상단 -->
      <div class="list-toolbar">
        <!-- 왼쪽 -->
        <div class="toolbar-left">
          <button
              type="button"
              class="btn btn-danger btn-sm toolbar-delete-btn"
              @click="deleteCode"
          >
            <i class="fa fa-cancel fa-fw me-1"></i>
            삭제
          </button>

          <div class="fw-bold text-secondary toolbar-total">
            전체
            <span class="text-primary">
              {{ (store.items?.length ?? 0).toLocaleString() }}
            </span>
            건
          </div>
        </div>

        <!-- 오른쪽 -->
        <div class="action-area">
          <div class="action-row">
          <!-- 상품정보만 등록 -->
          <div class="only-goods-box">
            <div class="form-check form-switch mb-0">
              <input
                  class="form-check-input"
                  type="checkbox"
                  id="onlyGoods"
                  v-model="store.selectOnlyGoods"
              />

              <label class="form-check-label" for="onlyGoods">
                상품정보만 등록
              </label>
            </div>
          </div>
          <div class="segment-group">
            <button
                type="button"
                class="segment-button"
                :disabled="excelDownloading"
                @click="excelDownload"
            >
              <i
                  class="fa fa-fw me-1"
                  :class="excelDownloading ? 'fa-spinner fa-spin' : 'fa-file-excel'"
              ></i>
              {{ excelDownloading ? '생성중' : '조회내역 엑셀 다운로드' }}
            </button>

          </div>
          <!-- 엑셀 그룹 -->
          <div class="segment-group">
            <button
                type="button"
                class="segment-button"
                :disabled="excelUploading"
                @click="openExcelUpload"
            >
              <i
                  class="fa fa-fw me-1"
                  :class="excelUploading ? 'fa-spinner fa-spin' : 'fa-upload'"
              ></i>
              {{ excelUploading ? '등록중' : '가맹점 일괄등록' }}
            </button>


            <button
                type="button"
                class="segment-button"
                @click="excelTemplateDownload"
            >
              <i class="fa fa-file-arrow-down fa-fw me-1"></i>
              양식 다운로드
            </button>
          </div>

          <!-- 상품 업로드 그룹 -->
          <div class="segment-group">
            <button
                type="button"
                class="segment-button"
                @click="goodsUpload(1)"
            >
              <i class="fa fa-rotate fa-fw me-1"></i>
              기존상품삭제후 신규업로드
            </button>

            <button
                type="button"
                class="segment-button"
                @click="goodsUpload(2)"
            >
              <i class="fa fa-plus fa-fw me-1"></i>
              기존상품유지후 추가
            </button>
          </div>

          <!-- 업로드 내역 -->
          <button
              type="button"
              class="btn btn-outline-secondary btn-sm upload-history-btn"
              @click="openModal"
          >
            <i class="fa fa-list fa-fw me-1"></i>
            업로드 내역
          </button>

          </div>

          <!-- 온누리 가맹점 엑셀 업로드 그룹 -->
          <div class="action-row">
            <span class="action-row-label">
              <i class="fa fa-ticket fa-fw me-1"></i>온누리상품권
            </span>
            <div class="segment-group">
              <button
                  type="button"
                  class="segment-button"
                  :disabled="onnuriStore.uploading"
                  @click="openOnnuriUpload"
              >
                <i
                    class="fa fa-fw me-1"
                    :class="onnuriStore.uploading ? 'fa-spinner fa-spin' : 'fa-upload'"
                ></i>
                {{ onnuriStore.uploading ? `업로드중 ${onnuriStore.uploadProgress}%` : '온누리 가맹점 업로드' }}
              </button>
              <button
                  type="button"
                  class="segment-button"
                  @click="openOnnuriHistory"
              >
                <i class="fa fa-list fa-fw me-1"></i>
                온누리 업로드 내역
              </button>
            </div>
          </div>
        </div>

        <input
            ref="excelFileInput"
            type="file"
            accept=".xlsx,.xls"
            style="display: none"
            @change="excelUpload"
        />
        <input
            ref="onnuriFileInput"
            type="file"
            accept=".xlsx,.xls"
            style="display: none"
            @change="onnuriExcelUpload"
        />
      </div>

      <hr />

      <!-- 테이블: 검색 중 진행 상태를 목록 전체에 표시 -->
      <div class="card border-0 search-list-container" :aria-busy="searching">
        <div v-if="searching" class="search-progress-track" role="progressbar"
             aria-label="음식점 목록 조회 중" aria-valuetext="검색 중">
          <div class="search-progress-indicator"></div>
        </div>
        <div v-if="searching" class="search-loading-overlay" role="status" aria-live="polite">
          <div class="search-loading-content">
            <span class="spinner-border text-primary" aria-hidden="true"></span>
            <strong>조회 중입니다</strong>
            <span class="text-muted">검색 조건에 맞는 음식점 목록을 불러오고 있습니다.</span>
          </div>
        </div>
        <div class="table-responsive mb-3">
          <table
              class="table table-hover table-panel text-nowrap align-middle mb-0"
              style="min-width: 1400px; overflow-x: auto"
          >
            <thead>
            <tr>
              <th>
                <div class="form-check">
                  <input
                      type="checkbox"
                      class="form-check-input"
                      id="allCheck"
                      v-model="allChecked"
                      @change="toggleAll"
                  />

                  <label
                      class="form-check-label"
                      for="allCheck"
                  ></label>
                </div>
              </th>

              <th>일련번호</th>
              <th>대표자명</th>
              <th>음식점 앱 등록상호</th>
              <th>음식점 전화번호</th>
              <th>음식점 사업자번호</th>
              <th>사업자 상호</th>
              <th>지역화폐 존재여부</th>
              <th>온누리 가맹점 여부</th>
              <th>보유스킴</th>
              <th>주문앱</th>
              <th>주소</th>
              <th>상품수</th>
              <th>수집일</th>
              <th>DB등록상태</th>
              <th width="120px">DB 등록일</th>
              <th width="120px">가맹점코드</th>
            </tr>
            </thead>

            <tbody>
            <tr
                v-for="item in paginatedData"
                :key="item.grStNo"
                @click="goToDetail(item.grStNo)"
                style="cursor: pointer"
            >
              <td
                  class="w-10px align-middle"
                  @click.stop="toggleItem(item.grStNo, item.stCode)"
              >
                <div class="form-check">
                  <input
                      type="checkbox"
                      class="form-check-input"
                      :id="'product' + item.grStNo"
                      :value="item.grStNo"
                      :checked="checkedItems.includes(item.grStNo)"
                  />

                  <label
                      class="form-check-label"
                      :for="'product' + item.grStNo"
                  ></label>
                </div>
              </td>

              <td>{{ item.grStNo }}</td>
              <td>{{ item.stOwner }}</td>
              <td>{{ item.stName }}</td>
              <td>{{ item.stTel }}</td>
              <td>{{ item.bizNum }}</td>
              <td>{{ item.bizName }}</td>
              <td class="text-center">
                <span
                    v-if="String(item.currencyYn ?? '').toUpperCase() === 'Y'"
                    class="currency-badge currency-badge--yes"
                >
                  <i class="fas fa-circle-check" aria-hidden="true"></i>
                  있음
                </span>
                <span
                    v-else-if="String(item.currencyYn ?? '').toUpperCase() === 'N'"
                    class="currency-badge currency-badge--no"
                >
                  <i class="fas fa-circle-minus" aria-hidden="true"></i>
                  없음
                </span>
                <span v-else class="text-muted">-</span>
              </td>
              <td class="text-center">
                <span
                    v-if="String(item.onrYn ?? '').toUpperCase() === 'Y'"
                    class="onr-badge onr-badge--yes"
                >
                  <i class="fas fa-circle-check" aria-hidden="true"></i>
                  가맹점
                </span>
                <span
                    v-else-if="String(item.onrYn ?? '').toUpperCase() === 'N'"
                    class="onr-badge onr-badge--no"
                >
                  <i class="fas fa-circle-minus" aria-hidden="true"></i>
                  비가맹점
                </span>
                <span v-else class="text-muted">-</span>
              </td>
              <td class="text-center">
                <div class="delivery-app-list">
                <span
                    v-if="item.baeminAppScheme"
                    class="delivery-app baemin"
                    title="배달의민족 연동"
                >
                  <span class="delivery-icon">배</span>
                  배민
                </span>
                  <span
                      v-if="item.coupangAppScheme"
                      class="delivery-app coupang"
                      title="쿠팡이츠 연동"
                  >
                  <span class="delivery-icon">C</span>
                  쿠팡
                </span>
                  <span
                      v-if="item.yogiyoAppScheme"
                      class="delivery-app yogiyo"
                      title="요기요 연동"
                  >
                  <span class="delivery-icon">요</span>
                  요기요
                </span>
                  <span
                      v-if="item.ddangyoAppScheme"
                      class="delivery-app ddangyo"
                      title="땡겨요 연동"
                  >
                    <span class="delivery-icon">땡</span>
                    땡겨요
                  </span>
                  <span
                      v-if="item.mukkebiAppScheme"
                      class="delivery-app mukkebi"
                      title="먹깨비 연동"
                  >
                    <span class="delivery-icon">먹</span>
                    먹깨비
                  </span>
                  <span v-if="
                      !item.baeminAppScheme &&
                      !item.coupangAppScheme &&
                      !item.yogiyoAppScheme &&
                      !item.ddangyoAppScheme &&
                      !item.mukkebiAppScheme
                    "
                        class="text-muted">-
                  </span>
                </div>
              </td>
              <td>
                  <span
                      class="badge border px-2 pt-5px pb-5px rounded fs-12px d-inline-flex align-items-center"
                      :class="[
                      { 'border-success text-success': item.appType === '1' },
                      { 'border-danger text-danger': item.appType === '2' },
                      { 'border-warning text-warning': item.appType === '3' },
                    ]"
                  >
                    <i class="fa fa-circle fs-9px fa-fw me-5px"></i>
                    {{ getAppName(item.appType) }}
                  </span>
              </td>

              <td>{{ item.stAddr }}</td>
              <td>{{ item.goodsCnt }} 개</td>
              <td>{{ item.putDate }}</td>

              <td>
                  <span :class="dbResultFont(item.dataStatus)">
                    {{ convertDataStatus(item.dataStatus) }}
                  </span>
              </td>

              <td>{{ item.modDate }}</td>

              <td
                  style="min-width: 150px; max-width: 150px"
                  @click.stop
              >
                <div class="input-group" style="width: 150px">
                  <input
                      type="text"
                      class="form-control bg-light border-0"
                      v-model="item.stCode"
                      placeholder="가맹점코드"
                      style="width: 60px"
                  />

                  <button
                      type="button"
                      class="btn btn-sm btn-white"
                      @click.stop="updateStCode(item.grStNo, item.stCode)"
                  >
                    <i class="fa fa-fw fa-plus"></i>
                    수정
                  </button>
                </div>
              </td>
            </tr>
            </tbody>
          </table>
        </div>

        <Pagenation
            v-model="currentPage"
            :total="store.items?.length ?? 0"
            :perPage="itemsPerPage"
        />
      </div>
    </panel-body>
  </panel>

  <UploadHistoryList
      :visible="modalVisible"
      @close="modalVisible = false"
  />

  <OnnuriUploadHistoryList
      :visible="onnuriModalVisible"
      @close="onnuriModalVisible = false"
  />
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { toast } from 'vue3-toastify';
import * as XLSX from 'xlsx';

import VueDatePicker from '@vuepic/vue-datepicker';
import '@vuepic/vue-datepicker/dist/main.css';
import 'vue3-toastify/dist/index.css';

import { useRestaurantStore } from '@/stores/restaurant/useRestaurantStore';
import SelectLabel from '@/components/common/SelectLabel.vue';
import Pagenation from '@/components/common/Pagenation.vue';
import UploadHistoryList from '@/views/restaurant/components/uploadHistoryList.vue';
import OnnuriUploadHistoryList from '@/views/restaurant/components/onnuriUploadHistoryList.vue';
import { useOnnuriStore } from '@/stores/restaurant/useOnnuriStore';

const store = useRestaurantStore();
const onnuriStore = useOnnuriStore();
const router = useRouter();

const modalVisible = ref(false);

/**
 * 온누리 가맹점 엑셀 업로드 (파일을 바이너리로 그대로 전송)
 */
const onnuriModalVisible = ref(false);
const onnuriFileInput = ref<HTMLInputElement | null>(null);

const openOnnuriUpload = () => {
  if (onnuriStore.uploading) return;
  onnuriFileInput.value?.click();
};

const openOnnuriHistory = async () => {
  onnuriModalVisible.value = true;
  await onnuriStore.callUploadHistory(1);
};

const onnuriExcelUpload = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  // 같은 파일을 다시 선택해도 change 이벤트가 발생하도록 초기화
  input.value = '';
  if (!file || onnuriStore.uploading) return;

  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    window.$emitter.emit('warning', '엑셀 파일(.xlsx, .xls)만 업로드할 수 있습니다.');
    return;
  }

  const sizeMb = (file.size / 1024 / 1024).toFixed(1);
  // confirm 팝업은 html로 렌더링되므로 파일명을 이스케이프
  const safeName = file.name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  window.$emitter.emit('confirm', {
    message: `온누리 전체 가맹점 파일을 업로드하시겠습니까?<br/>${safeName} (${sizeMb}MB)`,
    callback: async () => {
      const job = await onnuriStore.uploadExcel(file);
      if (!job) return;
      window.$emitter.emit(
          'success',
          `업로드가 접수되었습니다. (작업번호 ${job.hisId}) 처리 상태는 업로드 내역에서 확인하세요.`,
      );
      await openOnnuriHistory();
    },
  });
};

const allChecked = ref(false);
const checkedItems = ref<Array<string | number>>([]);
const checkStcodeItems = ref<string[]>([]);

const currentPage = ref(1);
const itemsPerPage = 13;

const excelFileInput = ref<HTMLInputElement | null>(null);

const excelUploading = ref(false);
const excelDownloading = ref(false);
const searching = ref(false);

const today = new Date();
today.setHours(0, 0, 0, 0);

const options = {
  onOpen: () => console.log('opened'),
  onClose: () => console.log(1),
  closeButton: true,
  closeOnClick: true,
  autoClose: 300,
  dangerouslyHTMLString: true,
  type: toast.TYPE.SUCCESS,
  hideProgressBar: true,
  position: toast.POSITION.BOTTOM_RIGHT,
  pauseOnHover: false,
  progress: 0.2,
  transition: 'slide',
  theme: 'auto',
};

/**
 * =========================================================
 * 날짜 (조회기간 제한 없음, 오늘 이후 선택 불가)
 * =========================================================
 */
const toDate = (value: any): Date | null => {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  date.setHours(0, 0, 0, 0);
  return date;
};

const minSearchEndDate = computed(() =>
    toDate(store.searchParams.startDate) || undefined
);

const maxSearchEndDate = computed(() => today);

// 시작일 변경 시 종료일을 오늘로 자동 설정
const setAutoEndDate = () => {
  if (!toDate(store.searchParams.startDate)) return;
  store.searchParams.endDate = new Date(today);
};

const validateSearchDate = () => {
  const startDate = toDate(store.searchParams.startDate);
  const endDate = toDate(store.searchParams.endDate);

  if (!startDate || !endDate) {
    window.$emitter.emit('warning', '조회기간을 시작일과 종료일 모두 선택해주세요.');
    return false;
  }
  if (startDate > today) {
    window.$emitter.emit('warning', '시작일은 오늘 이후로 선택할 수 없습니다.');
    return false;
  }
  if (endDate > today) {
    window.$emitter.emit('warning', '종료일은 오늘 이후로 선택할 수 없습니다.');
    return false;
  }
  if (startDate > endDate) {
    window.$emitter.emit('warning', '시작일은 종료일보다 늦을 수 없습니다.');
    return false;
  }
  return true;
};

watch(
    () => store.searchParams.startDate,
    (newValue, oldValue) => {
      if (!newValue) return;
      const newDate = toDate(newValue);
      const oldDate = toDate(oldValue);
      if (newDate && oldDate && newDate.getTime() === oldDate.getTime()) return;
      setAutoEndDate();
    }
);

// 종료일은 시작일 ~ 오늘 범위로만 보정 (3개월 제한 없음)
watch(
    () => store.searchParams.endDate,
    (newValue) => {
      const startDate = toDate(store.searchParams.startDate);
      const endDate = toDate(newValue);
      if (!startDate || !endDate) return;

      if (endDate > today) {
        store.searchParams.endDate = new Date(today);
      } else if (endDate < startDate) {
        store.searchParams.endDate = new Date(startDate);
      }
    }
);

/**
 * =========================================================
 * 검색
 * =========================================================
 */

const search = async () => {
  if (searching.value) {
    return;
  }

  if (!validateSearchDate()) {
    return;
  }

  searching.value = true;

  try {
    await nextTick();
    await store.callListAPI(() => {});
  } catch (error) {
    console.error(
        '검색 오류:',
        error
    );

    window.$emitter.emit(
        'warning',
        '검색 중 오류가 발생했습니다.'
    );
  } finally {
    searching.value = false;
  }
};

/**
 * 화면 진입 시 최초 조회.
 * 화면을 먼저 띄우고 목록/지역 API를 병렬로 호출하며, 목록 위에 검색 중 표시를 보여줍니다.
 */
onMounted(async () => {
  searching.value = true;
  try {
    await Promise.all([
      store.callListAPI(() => {}),
      store.callRegionList(),
    ]);
  } catch (error) {
    console.error('음식점 최초 조회 오류:', error);
  } finally {
    searching.value = false;
  }
});
/**
 * =========================================================
 * Excel 업로드
 * =========================================================
 */

interface StCodeUploadItem {
  grStNo: number;
  stCode: string;
  dbType: number;
}

const EXCEL_DB_TYPE_HEADER =
    '구분(1:메뉴삭제및등록, 2:메뉴신규등록, 3:가맹점코드매칭)';

const openExcelUpload = () => {
  if (excelUploading.value) {
    return;
  }

  if (excelFileInput.value) {
    excelFileInput.value.value = '';
  }

  excelFileInput.value?.click();
};

const excelUpload = async (
    event: Event
) => {
  const input =
      event.target as HTMLInputElement;

  const file =
      input.files?.[0];

  if (!file) {
    return;
  }

  excelUploading.value = true;

  try {
    /**
     * =====================================================
     * Excel 읽기
     * =====================================================
     */

    const arrayBuffer =
        await file.arrayBuffer();

    const workbook =
        XLSX.read(
            arrayBuffer,
            {
              type: 'array',
            }
        );

    const sheetName =
        workbook.SheetNames[0];

    if (!sheetName) {
      throw new Error(
          '엑셀 시트를 찾을 수 없습니다.'
      );
    }

    const worksheet =
        workbook.Sheets[sheetName];

    const rows =
        XLSX.utils.sheet_to_json<any>(
            worksheet,
            {
              raw: false,
              defval: '',
            }
        );

    if (rows.length === 0) {
      throw new Error(
          '엑셀에 등록할 데이터가 없습니다.'
      );
    }

    /**
     * =====================================================
     * 데이터 변환
     * =====================================================
     */

    const data: StCodeUploadItem[] =
        rows
            .filter((row: any) => {
              const grStNo =
                  String(
                      row['일련번호'] ?? ''
                  ).trim();

              const stCode =
                  String(
                      row['가맹점코드'] ?? ''
                  ).trim();

              const dbType =
                  String(
                      row[EXCEL_DB_TYPE_HEADER] ?? ''
                  ).trim();

              /**
               * 완전히 빈 행 제거
               */
              return (
                  grStNo !== '' ||
                  stCode !== '' ||
                  dbType !== ''
              );
            })
            .map(
                (
                    row: any,
                    index: number
                ) => {
                  const rowNumber =
                      index + 2;

                  const grStNoValue =
                      String(
                          row['일련번호'] ?? ''
                      ).trim();

                  const stCode =
                      String(
                          row['가맹점코드'] ?? ''
                      ).trim();

                  const dbTypeValue =
                      String(
                          row[EXCEL_DB_TYPE_HEADER] ?? ''
                      ).trim();

                  /**
                   * 일련번호 체크
                   */
                  if (!grStNoValue) {
                    throw new Error(
                        `${rowNumber}행의 일련번호가 없습니다.`
                    );
                  }

                  const grStNo =
                      Number(grStNoValue);

                  if (
                      Number.isNaN(grStNo)
                  ) {
                    throw new Error(
                        `${rowNumber}행의 일련번호 형식이 올바르지 않습니다.`
                    );
                  }

                  /**
                   * DB등록여부 체크
                   */
                  if (!dbTypeValue) {
                    throw new Error(
                        `${rowNumber}행의 DB등록여부가 없습니다.`
                    );
                  }

                  const dbType =
                      Number(dbTypeValue);

                  if (
                      ![1, 2, 3].includes(
                          dbType
                      )
                  ) {
                    throw new Error(
                        `${rowNumber}행의 DB등록여부는 1, 2, 3 중 하나여야 합니다.`
                    );
                  }

                  /**
                   * 3번
                   * 가맹점코드 등록일 때만
                   * stCode 필수
                   */
                  if (
                      dbType === 3 &&
                      !stCode
                  ) {
                    throw new Error(
                        `${rowNumber}행의 가맹점코드가 없습니다.`
                    );
                  }

                  return {
                    grStNo,
                    stCode,
                    dbType,
                  };
                }
            );

    if (
        data.length === 0
    ) {
      throw new Error(
          '처리할 데이터가 없습니다.'
      );
    }

    /**
     * =====================================================
     * 중복 일련번호 확인
     * =====================================================
     */

    const duplicateCheck =
        new Set<number>();

    for (
        const item of data
        ) {
      if (
          duplicateCheck.has(
              item.grStNo
          )
      ) {
        throw new Error(
            `중복된 일련번호가 있습니다. (${item.grStNo})`
        );
      }

      duplicateCheck.add(
          item.grStNo
      );
    }

    console.log(
        '===== 엑셀 원본 처리 데이터 =====',
        data
    );

    /**
     * =====================================================
     * Store에서 분기 처리
     * =====================================================
     */

    await store.excelBatchUpload(
        data,
        async () => {
          window.$emitter.emit(
              'success',
              `총 ${data.length}건의 엑셀 데이터 처리가 완료되었습니다.`
          );

          await search();
        }
    );

  } catch (error: any) {
    console.error(
        '엑셀 업로드 오류:',
        error
    );

    window.$emitter.emit(
        'warning',
        error?.message ||
        '엑셀 처리 중 오류가 발생했습니다.'
    );

  } finally {
    excelUploading.value =
        false;

    if (
        excelFileInput.value
    ) {
      excelFileInput.value.value =
          '';
    }
  }
};

/**
 * =========================================================
 * 일괄등록 양식 다운로드
 * =========================================================
 */

const excelTemplateDownload = () => {
  const rows = [
    [
      '일련번호',
      '가맹점코드',
      EXCEL_DB_TYPE_HEADER,
    ],

    /**드
     * 샘플
     */
    [10001, '', 1],
    [10002, '', 2],
    [10003, 'ST00003', 3],
  ];

  const worksheet =
      XLSX.utils.aoa_to_sheet(
          rows
      );

  worksheet['!cols'] = [
    {
      wch: 18,
    },
    {
      wch: 22,
    },
    {
      wch: 45,
    },
  ];

  worksheet['!autofilter'] = {
    ref:
        `A1:C${rows.length}`,
  };

  const workbook =
      XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      '가맹점코드_일괄등록'
  );

  XLSX.writeFile(
      workbook,
      '가맹점코드_일괄등록_양식.xlsx'
  );
};

/**
 * =========================================================
 * 기존 데이터 Excel 다운로드
 * =========================================================
 */

const excelDownload = async () => {
  if (excelDownloading.value) {
    return;
  }

  if (!store.items?.length) {
    window.$emitter.emit(
        'warning',
        '다운로드할 데이터가 없습니다.'
    );

    return;
  }

  excelDownloading.value = true;

  try {
    await nextTick();

    await new Promise(
        (resolve) =>
            setTimeout(
                resolve,
                20
            )
    );

    const headers = [
      '총판코드(5)(필수)',
      '배송그룹코드(4)',
      '가맹점명(15)(필수)',
      '앱표시명 (사업자명으로 등록)(15)',
      '로그인ID(20)(필수)',
      '비밀번호(50)(필수)',
      '인증용휴대전화(11)(필수)',
      '주소 (실제주소) (필수)',
      '상세주소',
      '가상계좌은행코드(생략)',
      '사업자번호(12)(필수)',
      '사업장명(필수)',
      '대표자명(13)(필수)',
      '사업장주소 (사업자등록증상)(필수)',
      '계산서용이메일(필수)',
      '업태',
      '업종',
      '대표자생년월일(6)(필수)',
      '가맹점전화번호(필수)',
      '마스터가맹점코드(7)',
      'DUA 상점일련번호',
      '가맹점코드',
      '처리상태',
      '처리메시지',
    ];

    const usedBizNums = new Set<string>();

    const getRandomAlpha = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

      return Array.from(
          { length: 2 },
          () => chars[
              Math.floor(
                  Math.random() * chars.length
              )
              ]
      ).join('');
    };

    const rows =
        store.items.map(
            (item: any) => {
              const bizNum =
                  String(
                      item.bizNum ?? ''
                  ).trim();

              let exportBizNum = '';

              if (bizNum) {
                let retryCount = 0;

                do {
                  const randomSuffix =
                      getRandomAlpha();

                  exportBizNum =
                      `${bizNum}${randomSuffix}`;

                  retryCount++;
                } while (
                    usedBizNums.has(exportBizNum) &&
                    retryCount < 100
                    );

                usedBizNums.add(exportBizNum);
              }

              return [
                '',
                '',
                item.stName ?? '',
                item.bizName ?? '',
                // 로그인 ID
                exportBizNum
                    ? `on${exportBizNum}`
                    : '',

                '0000',
                '01011112222',
                item.stAddr ?? '',
                '',
                '',

                // 사업자번호
                item.bizNum,
                item.bizName ?? '',
                item.stOwner ?? '',
                item.stAddr ?? '',
                'a@naver.com',
                '',
                '',
                '123456',
                item.stTel?.replaceAll('-', '') || '01011112222',
                /*item.stTel ? item.stTel?.replaceAll('-', '') : '01011112222',*/
                '',
                String(item.grStNo ?? ''),
                String(item.stCode ?? ''),
                '',
                '',
              ];
            }
        );

    const worksheet =
        XLSX.utils.aoa_to_sheet([
          headers,
          ...rows,
        ]);

    worksheet['!cols'] = [
      { wch: 18 },
      { wch: 18 },
      { wch: 25 },
      { wch: 32 },
      { wch: 25 },
      { wch: 18 },
      { wch: 23 },
      { wch: 45 },
      { wch: 30 },
      { wch: 25 },
      { wch: 22 },
      { wch: 25 },
      { wch: 20 },
      { wch: 45 },
      { wch: 30 },
      { wch: 18 },
      { wch: 18 },
      { wch: 25 },
      { wch: 22 },
      { wch: 25 },
      { wch: 20 },
      { wch: 15 },
      { wch: 35 },
      { wch: 22 },
    ];

    const workbook =
        XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        '상점일괄등록'
    );

    const now =
        new Date();

    const fileDate = [
      now.getFullYear(),
      String(
          now.getMonth() + 1
      ).padStart(2, '0'),
      String(
          now.getDate()
      ).padStart(2, '0'),
    ].join('');

    const fileTime = [
      String(
          now.getHours()
      ).padStart(2, '0'),
      String(
          now.getMinutes()
      ).padStart(2, '0'),
    ].join('');

    XLSX.writeFile(
        workbook,
        `상점일괄등록_${fileDate}_${fileTime}.xlsx`
    );

  } catch (error) {
    console.error(
        '엑셀 다운로드 오류:',
        error
    );

    window.$emitter.emit(
        'warning',
        '엑셀 다운로드 중 오류가 발생했습니다.'
    );

  } finally {
    excelDownloading.value =
        false;
  }
};

/**
 * =========================================================
 * 체크
 * =========================================================
 */

function toggleAll() {
  const pageItems =
      paginatedData.value;

  if (allChecked.value) {
    checkedItems.value =
        pageItems.map(
            (item: any) =>
                item.grStNo
        );

    checkStcodeItems.value =
        pageItems.map(
            (item: any) =>
                item.stCode
                    ? item.stCode
                    : '-1'
        );

  } else {
    checkedItems.value = [];
    checkStcodeItems.value = [];
  }
}

function toggleItem(
    grStNo: string | number,
    stCode: string
) {
  const index =
      checkedItems.value.indexOf(
          grStNo
      );

  if (index > -1) {
    checkedItems.value.splice(
        index,
        1
    );

    checkStcodeItems.value.splice(
        index,
        1
    );

  } else {
    checkedItems.value.push(
        grStNo
    );

    checkStcodeItems.value.push(
        stCode || '-1'
    );
  }

  allChecked.value =
      paginatedData.value.length > 0 &&
      checkedItems.value.length ===
      paginatedData.value.length;
}

/**
 * 업로드 내역
 */
const openModal = async () => {
  await store.callUploadHistory();

  modalVisible.value = true;
};

/**
 * 주문앱
 */
const getAppName = (
    appType: string | number
) => {
  if (String(appType) === '1') {
    return '배민';
  }

  if (String(appType) === '2') {
    return '쿠팡';
  }

  if (String(appType) === '3') {
    return '요기요';
  }

  return '';
};

/**
 * 페이지
 */
const paginatedData =
    computed(() => {
      const arr =
          store.items || [];

      const start =
          (currentPage.value - 1) *
          itemsPerPage;

      return arr.slice(
          start,
          start + itemsPerPage
      );
    });

/**
 * 지역
 */
const filteredSigunList =
    computed(() => {
      const sido =
          store.searchParams.sidoCode;

      const allOption = {
        label: '시/군/구',
        value: '',
      };

      if (!sido) {
        return [
          allOption,
          ...store.sigunList,
        ];
      }

      const list =
          store.sigunList.filter(
              (item: any) =>
                  String(
                      item.sigunCode
                  ).startsWith(
                      String(sido)
                  )
          );

      return [
        allOption,
        ...list,
      ];
    });

watch(
    currentPage,
    () => {
      allChecked.value = false;
      checkedItems.value = [];
      checkStcodeItems.value = [];
    }
);

watch(
    () => store.items?.length,
    () => {
      currentPage.value = 1;

      allChecked.value = false;
      checkedItems.value = [];
      checkStcodeItems.value = [];
    }
);

watch(
    () =>
        store.searchParams.sidoCode,
    () => {
      store.searchParams.sigunCode =
          '';
    }
);

/**
 * 기존상품삭제후 신규
 */
const goodsUpload = async (type) => {
  if (
      checkedItems.value.length === 0
  ) {
    window.$emitter.emit(
        'warning',
        '가맹점을 한개 이상 선택해주세요.'
    );

    return;
  }

  if (
      checkStcodeItems.value.includes(
          '-1'
      )
  ) {
    window.$emitter.emit(
        'warning',
        '가맹점 코드가 없는 음식점이 존재합니다.'
    );

    return;
  }

  await store.goodsUpload(
      {
        grStNoList:
        checkedItems.value,
      },
      () => {
        search();
      }, type, 1
  );
};

/**
 * 기존상품유지후 추가
 */
/*const usageUpload = async () => {
  if (
      checkedItems.value.length === 0
  ) {
    window.$emitter.emit(
        'warning',
        '가맹점을 한개 이상 선택해주세요.'
    );

    return;
  }

  if (
      checkStcodeItems.value.includes(
          '-1'
      )
  ) {
    window.$emitter.emit(
        'warning',
        '가맹점 코드가 없는 음식점이 존재합니다.'
    );

    return;
  }

  await store.usageUpload(
      {
        grStNoList:
        checkedItems.value,
      },
      () => {
        search();
      },2
  );
};*/

/**
 * 단건 수정
 */
const updateStCode = async (
    grStNo: number,
    stCode: string
) => {
  try {
    await store.updateStCodeAPI(
        {
          grStNo,
          stCode,
        },
        () => {
          toast.success(
              '<div class="d-flex space-between flex-start">' +
              '<h5>수정에 성공하였습니다.</h5>' +
              '</div>' +
              '<hr class="mt-0 mb-2" />' +
              '<strong>변경된 가맹점 코드: ' +
              stCode +
              '</strong>',
              options
          );

          search();
        }
    );

  } catch (error) {
    console.error(error);

    toast.error(
        '<div class="d-flex space-between flex-start">' +
        '<h5>수정에 실패하였습니다.</h5>' +
        '</div>',
        options
    );
  }
};

/**
 * 삭제
 */
const deleteCode = async () => {
  if (
      checkedItems.value.length === 0
  ) {
    window.$emitter.emit(
        'warning',
        '삭제할 가맹점을 최소 1개 이상 선택해주세요.'
    );

    return;
  }

  await store.deleteCodeAPI(
      {
        grStNoList:
        checkedItems.value,
      },
      () => {
        search();
      }
  );
};

/**
 * 상세
 */
function goToDetail(
    grStNo: string | number
) {
  router.push({
    name: 'RestaurantMenu',
    params: {
      id: grStNo,
    },
  });
}

/**
 * 상태
 */
const convertDataStatus = (
    val: string | number
) => {
  switch (String(val)) {
    case '1':
      return '미등록';

    case '2':
      return '등록완료';

    case '3':
      return '진행중';

    case '4':
      return '등록실패';

    default:
      return '';
  }
};

const dbResultFont = (
    val: string | number
) => {
  switch (String(val)) {
    case '1':
      return '';

    case '2':
      return 'text-bold';

    case '3':
      return 'text-info';

    case '4':
      return 'text-danger';

    default:
      return '';
  }
};
</script>

<style scoped>
/* 지역화폐 존재여부 배지 */
.currency-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 66px;
  padding: 5px 9px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.currency-badge--yes {
  color: #198754;
  background: #e8f6ee;
  border-color: #bfe7d1;
}

.currency-badge--no {
  color: #6c757d;
  background: #f1f3f5;
  border-color: #dee2e6;
}

/* 온누리 가맹점 여부 배지 */
.onr-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 76px;
  padding: 5px 9px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.onr-badge--yes {
  color: #8a6016;
  background: #fff5dc;
  border-color: #f2dfab;
}

.onr-badge--no {
  color: #6c757d;
  background: #f1f3f5;
  border-color: #dee2e6;
}

/* 검색 중 테이블을 가리고 상단에 무한 진행바를 표시 */
.search-list-container {
  position: relative;
  min-height: 230px;
}

.search-progress-track {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  overflow: hidden;
  background: rgba(52, 143, 226, 0.14);
  z-index: 12;
}

.search-progress-indicator {
  position: absolute;
  width: 35%;
  height: 100%;
  background: #348fe2;
  border-radius: 4px;
  animation: search-progress 1.25s ease-in-out infinite;
}

@keyframes search-progress {
  from { left: -35%; }
  to { left: 100%; }
}

.search-loading-overlay {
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

.search-loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 22px;
  text-align: center;
  font-size: 14px;
}

.search-loading-content .text-muted { font-size: 12px; }
.search-loading-content .spinner-border { width: 2rem; height: 2rem; }

@media (prefers-reduced-motion: reduce) {
  .search-progress-indicator { animation-duration: 3s; }
}

.input-group .btn {
  z-index: unset;
}

.text-bold {
  font-weight: bold;
}

/* ============================= */
/* 오른쪽 액션 영역 */
/* ============================= */

/* 상단 툴바: 왼쪽(삭제/건수)은 줄바꿈 없이 고정, 오른쪽은 작업 줄 단위로 정렬 */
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

.toolbar-delete-btn,
.toolbar-total {
  white-space: nowrap;
}

.action-area {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  min-width: 0;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.action-row-label {
  display: inline-flex;
  align-items: center;
  color: #667085;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

/* 상품정보만 등록 */
.only-goods-box {
  height: 33px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  border: 1px solid #d9dde3;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
  white-space: nowrap;
}

/* ============================= */
/* 스크린샷 스타일 세그먼트 버튼 */
/* ============================= */

.segment-group {
  display: inline-flex;
  align-items: stretch;
  overflow: hidden;
  border: 1px solid #d8dde5;
  border-radius: 8px;
  background: #f1f3f6;
}

.segment-button {
  height: 33px;
  padding: 0 13px;

  display: inline-flex;
  align-items: center;
  justify-content: center;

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

.segment-button:last-child {
  border-right: 0;
}

.segment-button:hover:not(:disabled) {
  background: #e0e4ea;
}

.segment-button:active:not(:disabled) {
  background: #cdd3dc;
}

.segment-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 업로드 내역 */
.upload-history-btn {
  height: 33px;
  border-radius: 8px;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
}

/* 모바일/좁은 화면 */
@media (max-width: 1400px) {
  .segment-button {
    padding-left: 10px;
    padding-right: 10px;
  }
}

.delivery-app-list {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  white-space: nowrap;
  gap: 5px;
}

.delivery-app {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 5px;
  padding: 3px 7px 3px 3px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
  border: 1px solid transparent;
}

.delivery-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  color: #fff;
}

/* 배달의민족 */
.delivery-app.baemin {
  background: #e5f8f6;
  color: #159c98;
  border-color: #c5eeeb;
}

.baemin .delivery-icon {
  background: #2ac1bc;
}

/* 쿠팡이츠 */
.delivery-app.coupang {
  background: #fdeceb;
  color: #d73a30;
  border-color: #f8d1cc;
}

.coupang .delivery-icon {
  background: #e44338;
}

/* 요기요 */
.delivery-app.yogiyo {
  background: #fdeaf1;
  color: #df1253;
  border-color: #f9cddd;
}

.yogiyo .delivery-icon {
  background: #fa0050;
}

/* 땡겨요 */
.delivery-app.ddangyo {
  background: #fff1e5;
  color: #db691c;
  border-color: #ffe0c5;
}

.ddangyo .delivery-icon {
  background: #f58220;
}

/* 먹깨비 */
.delivery-app.mukkebi {
  background: #f1ebfc;
  color: #7048ad;
  border-color: #e3d7f5;
}

.mukkebi .delivery-icon {
  background: #7952b3;
}
</style>
