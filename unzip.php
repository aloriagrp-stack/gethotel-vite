<?php
@set_time_limit(300);
@ini_set('max_execution_time', '300');
header('Access-Control-Allow-Origin: *');
header('Content-Type: text/plain');

$action = isset($_GET['action']) ? $_GET['action'] : 'all';

function extractZip($zipPath, $destDir) {
    if (!file_exists($zipPath)) {
        echo "Zip file not found: $zipPath\n";
        return false;
    }
    @mkdir($destDir, 0755, true);
    if (class_exists('ZipArchive')) {
        $zip = new ZipArchive();
        if ($zip->open($zipPath) === TRUE) {
            $zip->extractTo($destDir);
            $zip->close();
            echo "Extracted $zipPath via ZipArchive to $destDir\n";
            return true;
        }
    }
    exec("unzip -o '$zipPath' -d '$destDir' 2>&1", $out);
    echo "Unzipped to $destDir: " . implode("\n", (array)$out) . "\n";
    return true;
}

function recurseCopy($src, $dst) {
    $dir = @opendir($src);
    @mkdir($dst, 0755, true);
    while (false !== ($file = @readdir($dir))) {
        if (($file != '.') && ($file != '..')) {
            if (is_dir($src . '/' . $file)) {
                recurseCopy($src . '/' . $file, $dst . '/' . $file);
            } else {
                @copy($src . '/' . $file, $dst . '/' . $file);
            }
        }
    }
    @closedir($dir);
}

function syncAndRestartBackend() {
    echo "\n=== SYNCING BACKEND TO HOME DIR ===\n";
    $srcDir = '/home/vgyuvmpi/gethotel_backend/';
    $targetDir = '/home/vgyuvmpi/';
    $items = ['server.js', 'package.json', 'routes', 'controllers', 'config', 'middleware', 'prisma', 'utils', 'services', 'data', 'node_modules/.prisma', 'node_modules/@prisma'];
    foreach ($items as $item) {
        $src = $srcDir . $item;
        $dest = $targetDir . $item;
        if (file_exists($src)) {
            if (is_dir($src)) {
                recurseCopy($src, $dest);
                echo "Synced dir: $item\n";
            } else {
                @copy($src, $dest);
                echo "Copied file: $item\n";
            }
        }
    }

    echo "\n=== RESTARTING PASSENGER / NODE ===\n";
    $restartPaths = [
        '/home/vgyuvmpi/tmp/restart.txt',
        '/home/vgyuvmpi/public_html/tmp/restart.txt',
        '/home/vgyuvmpi/gethotel_backend/tmp/restart.txt'
    ];
    foreach ($restartPaths as $rp) {
        @mkdir(dirname($rp), 0755, true);
        @file_put_contents($rp, time());
        echo "Restart triggered via $rp\n";
    }
}

// 1. EXTRACT BACKEND (RUN FIRST - fast and critical)
if ($action === 'all' || $action === 'extract_backend' || $action === 'extract_all') {
    echo "=== 1. EXTRACTING BACKEND.ZIP ===\n";
    $backendZip = '/home/vgyuvmpi/public_html/backend.zip';
    if (file_exists($backendZip)) {
        $targets = ['/home/vgyuvmpi/', '/home/vgyuvmpi/gethotel_backend/'];
        foreach ($targets as $t) {
            extractZip($backendZip, $t);
        }
        syncAndRestartBackend();
    } else {
        echo "Backend zip not found at $backendZip\n";
    }
}

// 2. EXTRACT AI FRONTEND
if ($action === 'all' || $action === 'extract_ai' || $action === 'extract_all') {
    echo "\n=== 2. EXTRACTING AI FRONTEND ===\n";
    $aiZips = [
        '/home/vgyuvmpi/ai.gethotelstays.com/ai-frontend.zip',
        '/home/vgyuvmpi/public_html/ai-frontend.zip'
    ];
    $aiDest = '/home/vgyuvmpi/ai.gethotelstays.com/';
    foreach ($aiZips as $az) {
        if (file_exists($az)) {
            extractZip($az, $aiDest);
            break;
        }
    }
}

// 3. EXTRACT MAIN FRONTEND
if ($action === 'all' || $action === 'extract_frontend' || $action === 'extract_all') {
    echo "\n=== 3. EXTRACTING FRONTEND.ZIP TO PUBLIC_HTML ===\n";
    $frontendZip = '/home/vgyuvmpi/public_html/frontend.zip';
    if (file_exists($frontendZip)) {
        extractZip($frontendZip, '/home/vgyuvmpi/public_html/');
    } else {
        echo "Frontend zip not found at $frontendZip\n";
    }
}

// 4. EXTRACT & CLEAN BLOGS (GHS NEWS)
if ($action === 'all' || $action === 'extract_blogs' || $action === 'extract_all' || $action === 'clean_blogs') {
    echo "\n=== 4. EXTRACTING & CLEANING BLOGS.GETHOTELSTAYS.COM ===\n";
    $blogsZips = [
        '/home/vgyuvmpi/blogs.gethotelstays.com/blogs.zip',
        '/home/vgyuvmpi/public_html/blogs.zip'
    ];
    $blogsDest = '/home/vgyuvmpi/blogs.gethotelstays.com/';
    foreach ($blogsZips as $bz) {
        if (file_exists($bz)) {
            extractZip($bz, $blogsDest);
            break;
        }
    }

    // Allowed HTML files (Only index.html + 10 authoritative dispatches)
    $allowedHtml = [
        'index.html',
        'ai-moving-from-travel-inspiration-to-hotel-booking.html',
        'openai-business-profiles-chatgpt-hotel-discovery.html',
        'global-tourism-trends-un-tourism-world-bank-2026.html',
        'vietnam-airlines-ahmedabad-hanoi-direct-flights-india.html',
        'bloom-hotels-75-million-funding-kedaara-capital-india.html',
        'ai-search-new-battleground-hotel-visibility.html',
        'ai-concierges-whatsapp-messaging-qr-codes-hotels.html',
        'smart-hotels-connected-operations-energy-management.html',
        'skyscanner-hotel-inspiration-lists-travel-discovery.html',
        'hotels-ai-adoption-gap-managers-frontline-teams.html'
    ];

    $dh = @opendir($blogsDest);
    if ($dh) {
        while (false !== ($f = @readdir($dh))) {
            if (substr($f, -5) === '.html' && !in_array($f, $allowedHtml)) {
                @unlink($blogsDest . $f);
                echo "Deleted obsolete blog: $f\n";
            }
        }
        @closedir($dh);
    }
}

echo "\nALL REQUESTED OPERATIONS COMPLETED SUCCESSFULLY.\n";
