import { validateImageFile, MAX_FILE_SIZE_BYTES } from '../utils/imageCompressor';

describe('validateImageFile', () => {
  it('menerima format JPG, PNG, WebP, dan HEIC di bawah 5 MB', () => {
    expect(validateImageFile(1024 * 1024, 'file:///storage/ps5.jpg').isValid).toBe(true);
    expect(validateImageFile(2 * 1024 * 1024, 'file:///storage/motor.PNG').isValid).toBe(true);
    expect(validateImageFile(500 * 1024, 'file:///storage/jepang.webp').isValid).toBe(true);
    expect(validateImageFile(3 * 1024 * 1024, 'file:///storage/iphone.heic').isValid).toBe(true);
    expect(validateImageFile(undefined, 'data:image/jpeg;base64,/9j/4AAQ').isValid).toBe(true);
  });

  it('menolak file yang ukurannya melebihi 5 MB', () => {
    const result = validateImageFile(MAX_FILE_SIZE_BYTES + 1, 'file:///storage/huge.jpg');

    expect(result.isValid).toBe(false);
    expect(result.errorMessage).toContain('5 MB');
  });

  it('menolak format file yang tidak didukung seperti PDF atau EXE', () => {
    const pdfResult = validateImageFile(100000, 'file:///storage/dokumen.pdf');
    const exeResult = validateImageFile(100000, 'file:///storage/program.exe');

    expect(pdfResult.isValid).toBe(false);
    expect(pdfResult.errorMessage).toContain('tidak didukung');
    expect(exeResult.isValid).toBe(false);
  });
});

