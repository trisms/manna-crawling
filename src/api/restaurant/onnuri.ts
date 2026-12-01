import type { AxiosProgressEvent } from 'axios';
import { getApiCall } from '@/api/services';
import { getV1 } from '@/utils/api/ApiPath';

export const onnuriAPI = {
	/**
	 * 온누리 전체 가맹점 엑셀 업로드.
	 * 서버는 multipart/form-data의 `file` 파트로 엑셀 바이너리를 받습니다.
	 * (Content-Type은 boundary 포함해 브라우저가 자동 설정)
	 */
	async upload(file: File, onUploadProgress?: (event: AxiosProgressEvent) => void) {
		const formData = new FormData();
		formData.append('file', file, file.name);

		return await getApiCall().post(getV1('/onnuri/upload'), formData, {
			// 대용량(수십 MB) 파일 전송 + 서버 처리 대기 중 기본 타임아웃(100초)에 걸리지 않도록 해제
			timeout: 0,
			onUploadProgress,
		});
	},
	/** 온누리 업로드 히스토리 조회. page/size 모두 쿼리스트링 */
	async uploadHistory(params: { page: number; size: number }) {
		return await getApiCall().get(getV1('/onnuri/upload/history'), params);
	},
};
