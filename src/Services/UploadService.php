<?php
declare(strict_types=1);

namespace App\Services;

class UploadService
{
    private const MAX_PDF_SIZE   = 52428800; // 50 MB
    private const MAX_IMAGE_SIZE = 10485760; // 10 MB

    private const ALLOWED_IMAGE_MIMES = [
        "image/jpeg" => "jpg",
        "image/png"  => "png",
        "image/webp" => "webp",
    ];

    /**
     * Upload seguro de arquivo PDF.
     * Valida: MIME real (finfo), extensão, tamanho.
     * Nome: UUID aleatório + .pdf
     * Destino: storage/pdfs/
     *
     * @param array{name: string, type: string, tmp_name: string, error: int, size: int} $file
     * @return array{success: bool, filename?: string, mime_type?: string, size?: int, error?: string}
     */
    public static function uploadPdf(array $file): array
    {
        if (!isset($file["tmp_name"]) || $file["error"] !== UPLOAD_ERR_OK) {
            return ["success" => false, "error" => self::getUploadErrorMessage($file["error"] ?? UPLOAD_ERR_NO_FILE)];
        }

        if ($file["size"] > self::MAX_PDF_SIZE) {
            return ["success" => false, "error" => "O arquivo PDF excede o tamanho máximo permitido de 50MB."];
        }

        $extension = strtolower(pathinfo($file["name"], PATHINFO_EXTENSION));
        if ($extension !== "pdf") {
            return ["success" => false, "error" => "Extensão de arquivo inválida. Apenas arquivos .pdf são aceitos."];
        }

        if (!file_exists($file["tmp_name"]) || !is_readable($file["tmp_name"])) {
            return ["success" => false, "error" => "Arquivo temporário inacessível."];
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $realMime = $finfo->file($file["tmp_name"]);

        if ($realMime !== "application/pdf") {
            return ["success" => false, "error" => "Arquivo rejeitado: o conteúdo não corresponde a um documento PDF autêntico (MIME detectado: " . htmlspecialchars((string)$realMime) . ")."];
        }

        $storageDir = APP_ROOT . "/storage/pdfs";
        if (!is_dir($storageDir) && !mkdir($storageDir, 0755, true) && !is_dir($storageDir)) {
            return ["success" => false, "error" => "Não foi possível criar o diretório de armazenamento de PDFs."];
        }

        $filename = self::generateUuid() . ".pdf";
        $destination = $storageDir . "/" . $filename;

        $saved = is_uploaded_file($file["tmp_name"])
            ? move_uploaded_file($file["tmp_name"], $destination)
            : copy($file["tmp_name"], $destination);

        if (!$saved) {
            return ["success" => false, "error" => "Falha ao gravar o arquivo PDF no servidor."];
        }

        @chmod($destination, 0644);

        return [
            "success"   => true,
            "filename"  => $filename,
            "mime_type" => "application/pdf",
            "size"      => (int) $file["size"],
        ];
    }

    /**
     * Upload seguro de imagem (jpg/png/webp).
     * Destino: storage/uploads/ e public/uploads/
     *
     * @param array{name: string, type: string, tmp_name: string, error: int, size: int} $file
     * @return array{success: bool, filename?: string, path?: string, error?: string}
     */
    public static function uploadImage(array $file): array
    {
        if (!isset($file["tmp_name"]) || $file["error"] !== UPLOAD_ERR_OK) {
            return ["success" => false, "error" => self::getUploadErrorMessage($file["error"] ?? UPLOAD_ERR_NO_FILE)];
        }

        if ($file["size"] > self::MAX_IMAGE_SIZE) {
            return ["success" => false, "error" => "A imagem excede o tamanho máximo de 10MB."];
        }

        $extension = strtolower(pathinfo($file["name"], PATHINFO_EXTENSION));
        $allowedExtensions = ["jpg", "jpeg", "png", "webp"];
        if (!in_array($extension, $allowedExtensions, true)) {
            return ["success" => false, "error" => "Extensão de imagem não permitida. Use JPG, PNG ou WebP."];
        }

        if (!file_exists($file["tmp_name"]) || !is_readable($file["tmp_name"])) {
            return ["success" => false, "error" => "Arquivo temporário inacessível."];
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $realMime = $finfo->file($file["tmp_name"]);

        if (!array_key_exists($realMime, self::ALLOWED_IMAGE_MIMES)) {
            return ["success" => false, "error" => "Formato de imagem inválido. O arquivo não é um JPEG, PNG ou WebP autêntico."];
        }

        $ext = self::ALLOWED_IMAGE_MIMES[$realMime];
        $filename = self::generateUuid() . "." . $ext;

        $publicDir  = PUBLIC_PATH . "/uploads";
        $storageDir = APP_ROOT . "/storage/uploads";

        if (!is_dir($publicDir) && !mkdir($publicDir, 0755, true) && !is_dir($publicDir)) {
            return ["success" => false, "error" => "Falha ao preparar diretório público de uploads."];
        }
        if (!is_dir($storageDir) && !mkdir($storageDir, 0755, true) && !is_dir($storageDir)) {
            return ["success" => false, "error" => "Falha ao preparar diretório de armazenamento."];
        }

        $destPublic  = $publicDir . "/" . $filename;
        $destStorage = $storageDir . "/" . $filename;

        $saved = is_uploaded_file($file["tmp_name"])
            ? move_uploaded_file($file["tmp_name"], $destPublic)
            : copy($file["tmp_name"], $destPublic);

        if (!$saved) {
            return ["success" => false, "error" => "Falha ao salvar a imagem enviada."];
        }

        @chmod($destPublic, 0644);
        @copy($destPublic, $destStorage);

        return [
            "success"  => true,
            "filename" => $filename,
            "path"     => "/uploads/" . $filename,
        ];
    }

    private static function generateUuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr((ord($data[6]) & 0x0f) | 0x40); // v4
        $data[8] = chr((ord($data[8]) & 0x3f) | 0x80); // variant
        return vsprintf("%s%s-%s-%s-%s-%s%s%s", str_split(bin2hex($data), 4));
    }

    private static function getUploadErrorMessage(int $errorCode): string
    {
        return match ($errorCode) {
            UPLOAD_ERR_INI_SIZE   => "O arquivo excede o limite definido na configuração do servidor.",
            UPLOAD_ERR_FORM_SIZE  => "O arquivo excede o limite especificado no formulário.",
            UPLOAD_ERR_PARTIAL    => "O upload do arquivo foi interrompido parcialmente.",
            UPLOAD_ERR_NO_FILE    => "Nenhum arquivo foi selecionado para upload.",
            UPLOAD_ERR_NO_TMP_DIR => "Diretório temporário ausente no servidor.",
            UPLOAD_ERR_CANT_WRITE => "Falha ao gravar arquivo em disco.",
            UPLOAD_ERR_EXTENSION  => "Upload impedido por extensão do PHP.",
            default               => "Erro desconhecido durante o upload do arquivo.",
        };
    }
}
