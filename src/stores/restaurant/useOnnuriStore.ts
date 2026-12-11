import { defineStore } from 'pinia';
import { onnuriAPI } from '@/api/restaurant/onnuri';

/** READING 엑셀 읽는 중 / LOADING 엑셀 데이터 적재중 / MATCHING 매칭 중 / DONE 완료 / FAILED 실패 */
export type OnnuriUploadStatus = 'READING' | 'LOADING' | 'MATCHING' | 'DONE' | 'FAILED';

/** OnrUploadJobResDto */
export interface OnnuriUploadHistory {
	hisId: number; // 작업 번호 (ONR_UPLOAD_HISTORY.HIS_ID)
	fileName: string; // 업로드 파일명
	fileSize: string; // 파일 크기 (MB, 소수점 버림) ex) 90MB
	putUserId: string; // 업로드한 관리자 ID
	status: OnnuriUploadStatus;
	missingHeaders: string[]; // 엑셀에 없어 빈 값으로 채운 컬럼
	/** 매칭 결과 요약 (DONE 일 때) */
	summary: {
		savedCnt: number; // 엑셀 데이터 적재 건수
		updatedCnt: number; // 이미 매칭돼 있던 가맹점 중 온누리 정보 갱신 건수
		newMatchedCnt: number; // 이번에 새로 매칭된 가맹점 수
		existingMatchedCnt: number; // 기존매칭건수
	} | null;
	error: string | null; // 실패 사유 (FAILED 일 때)
	startedAt: string; // 시작 시각 (YYYY-MM-DD HH:MM:SS)
	finishedAt: string | null; // 종료 시각 (YYYY-MM-DD HH:MM:SS)
}

/** 서버가 아직 처리 중인 상태. 이 상태의 내역이 있으면 팝업에서 자동 새로고침합니다. */
export const ONNURI_IN_PROGRESS_STATUSES: string[] = ['READING', 'LOADING', 'MATCHING'];

/** 히스토리 API 규칙: page는 1부터, size는 최소 10 */
const HISTORY_MIN_SIZE = 10;

const formatDateOnly = (value: Date | string | null): string | undefined => {
	if (!value) return undefined;
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return undefined;
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
};

const errorMessage = (res: any, fallback: string) =>
	res?.response?.data?.message || res?.data?.message || res?.message || fallback;

export const useOnnuriStore = defineStore('useOnnuriStore', {
	state: () => ({
		uploading: false,
		uploadProgress: 0, // 0~100

		historyList: [] as OnnuriUploadHistory[],
		historyTotalPages: 0,
		historyTotalSize: 0,
		historyPage: 1, // UI: 1부터 시작
		historySize: HISTORY_MIN_SIZE, // 서버 최소 size = 10
		historyLoading: false,
		historyError: '',
		historySearchParams: {
			startDate: null as Date | null,
			endDate: null as Date | null,
			status: '',
			fileName: '',
		},
	}),
	actions: {
		/**
		 * 온누리 전체 가맹점 엑셀 업로드 (바이너리 전송).
		 * 성공 여부를 반환하고, 실패 시 오류 알림을 띄웁니다.
		 */
		/**
		 * 응답 data는 생성된 업로드 작업(OnrUploadJobResDto, 보통 status=READING)이며,
		 * 이후 처리 상태는 히스토리 API로 확인합니다. 실패 시 null.
		 */
		async uploadExcel(file: File): Promise<OnnuriUploadHistory | null> {
			if (this.uploading) return null;

			this.uploading = true;
			this.uploadProgress = 0;
			try {
				const res: any = await onnuriAPI.upload(file, (event) => {
					if (event.total) {
						this.uploadProgress = Math.min(100, Math.round((event.loaded / event.total) * 100));
					}
				});

				if (res instanceof Error || res?.data?.success === false) {
					throw new Error(errorMessage(res, '온누리 가맹점 엑셀 업로드에 실패했습니다.'));
				}
				const job: OnnuriUploadHistory | undefined = res?.data?.data;
				if (!job || job.hisId === undefined || job.hisId === null) {
					console.error('[온누리 업로드] 예상과 다른 API 응답:', res?.data);
					throw new Error('온누리 업로드 응답에 작업 정보(data)가 없습니다.');
				}
				return job;
			} catch (error: any) {
				console.error('온누리 엑셀 업로드 오류:', error);
				window.$emitter.emit('error', error?.message || '온누리 가맹점 엑셀 업로드에 실패했습니다.');
				return null;
			} finally {
				this.uploading = false;
			}
		},

		/**
		 * 온누리 업로드 히스토리 서버 페이지네이션.
		 * @param page 1부터 시작
		 * @param silent true면 로딩 표시 없이 조용히 갱신(자동 새로고침용)
		 */
		async callUploadHistory(page: number = 1, silent = false) {
			if (this.historyLoading) return;

			const targetPage = Math.max(1, Math.trunc(Number(page) || 1));
			const requestedSize = Math.max(HISTORY_MIN_SIZE, Math.trunc(Number(this.historySize) || HISTORY_MIN_SIZE));

			if (!silent) this.historyLoading = true;
			this.historyError = '';

			try {
				const fileName = this.historySearchParams.fileName.trim();
				const res: any = await onnuriAPI.uploadHistory({
					page: targetPage,
					size: requestedSize,
					startDate: formatDateOnly(this.historySearchParams.startDate),
					endDate: formatDateOnly(this.historySearchParams.endDate),
					status: this.historySearchParams.status || undefined,
					fileName: fileName || undefined,
				});
				if (res instanceof Error || !res || res.data?.success === false) {
					throw new Error(errorMessage(res, '온누리 업로드 내역 조회에 실패했습니다.'));
				}

				const pageData = res.data?.data;
				if (!pageData || !Array.isArray(pageData.histories)) {
					console.error('[온누리 업로드 내역] 예상과 다른 API 응답:', res.data);
					throw new Error('온누리 업로드 내역 API의 data.histories 배열을 확인해주세요.');
				}

				const serverSize = Number(pageData.size);
				const size = Number.isInteger(serverSize) && serverSize >= HISTORY_MIN_SIZE ? serverSize : requestedSize;
				const serverTotalSize = Number(pageData.totalSize);
				const totalSize = Number.isFinite(serverTotalSize) && serverTotalSize > 0
					? serverTotalSize : pageData.histories.length;
				const serverTotalPages = Number(pageData.totalPages);
				const totalPages = Math.max(
					1,
					Number.isInteger(serverTotalPages) && serverTotalPages > 0 ? serverTotalPages : 0,
					Math.ceil(totalSize / size),
				);

				this.historyList = pageData.histories;
				this.historyTotalSize = totalSize;
				this.historyTotalPages = totalPages;
				this.historyPage = targetPage;
				this.historySize = size;
			} catch (error: any) {
				console.error('온누리 업로드 내역 조회 오류:', error);
				if (silent) return; // 자동 새로고침 실패 시 기존 목록 유지
				this.historyList = [];
				this.historyTotalSize = 0;
				this.historyTotalPages = 0;
				this.historyPage = targetPage;
				this.historyError = error?.message || '온누리 업로드 내역 조회 중 오류가 발생했습니다.';
			} finally {
				if (!silent) this.historyLoading = false;
			}
		},
	},
});
