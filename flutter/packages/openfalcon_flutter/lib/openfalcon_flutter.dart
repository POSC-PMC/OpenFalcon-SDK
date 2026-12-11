// SPDX-License-Identifier: MIT
library openfalcon_flutter;

import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class OpenFalconDirs {
  final String app;
  final String data;
  final String tmp;
  final String shared;

  const OpenFalconDirs({
    required this.app,
    required this.data,
    required this.tmp,
    required this.shared,
  });

  factory OpenFalconDirs.fromJson(Map<String, dynamic> json) {
    return OpenFalconDirs(
      app: (json['app'] ?? '').toString(),
      data: (json['data'] ?? '').toString(),
      tmp: (json['tmp'] ?? '').toString(),
      shared: (json['shared'] ?? '').toString(),
    );
  }
}

class OpenFalconDeviceInfo {
  final String boardId;
  final String platformId;
  final String deviceModel;
  final String shortModel;
  final String osName;
  final int screenWidth;
  final int screenHeight;
  final int designHeight;
  final String gripHand;
  final bool supportsLeftHandMode;
  final int screenRotation;
  final int batteryPercent;
  final bool charging;
  final int brightness;
  final int backlightMax;
  final int memAvailableKB;
  final OpenFalconDirs dirs;

  const OpenFalconDeviceInfo({
    required this.boardId,
    required this.platformId,
    required this.deviceModel,
    required this.shortModel,
    required this.osName,
    required this.screenWidth,
    required this.screenHeight,
    required this.designHeight,
    required this.gripHand,
    required this.supportsLeftHandMode,
    required this.screenRotation,
    required this.batteryPercent,
    required this.charging,
    required this.brightness,
    required this.backlightMax,
    required this.memAvailableKB,
    required this.dirs,
  });

  factory OpenFalconDeviceInfo.fromJson(Map<String, dynamic> json) {
    final dirsRaw = json['dirs'];
    final dirsMap = dirsRaw is Map
        ? dirsRaw.map((k, v) => MapEntry(k.toString(), v))
        : <String, dynamic>{};
    return OpenFalconDeviceInfo(
      boardId: (json['boardId'] ?? '').toString(),
      platformId: (json['platformId'] ?? '').toString(),
      deviceModel: (json['deviceModel'] ?? '').toString(),
      shortModel: (json['shortModel'] ?? '').toString(),
      osName: (json['osName'] ?? '').toString(),
      screenWidth: (json['screenWidth'] as num?)?.toInt() ?? 0,
      screenHeight: (json['screenHeight'] as num?)?.toInt() ?? 0,
      designHeight: (json['designHeight'] as num?)?.toInt() ?? 240,
      gripHand: (json['gripHand'] ?? 'right').toString(),
      supportsLeftHandMode: json['supportsLeftHandMode'] == true,
      screenRotation: (json['screenRotation'] as num?)?.toInt() ?? 0,
      batteryPercent: (json['batteryPercent'] as num?)?.toInt() ?? 100,
      charging: json['charging'] == true,
      brightness: (json['brightness'] as num?)?.toInt() ?? 80,
      backlightMax: (json['backlightMax'] as num?)?.toInt() ?? 255,
      memAvailableKB: (json['memAvailableKB'] as num?)?.toInt() ?? -1,
      dirs: OpenFalconDirs.fromJson(dirsMap),
    );
  }
}

class OpenFalconAidEvent {
  final String type;
  final Map<String, dynamic> data;

  const OpenFalconAidEvent(this.type, this.data);
}

class OpenFalcon {
  OpenFalcon._();

  static const MethodChannel _channel =
      MethodChannel('openfalcon/bridge', JSONMethodCodec());

  static final StreamController<OpenFalconAidEvent> _aidCtrl =
      StreamController<OpenFalconAidEvent>.broadcast();
  static bool _handlerInstalled = false;

  static void _ensureHandler() {
    if (_handlerInstalled) return;
    _handlerInstalled = true;
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'onAidEvent' && call.arguments is Map) {
        final args = call.arguments as Map;
        final evType = (args['type'] ?? '').toString();
        final rawData = args['data'];
        final dataMap = rawData is Map
            ? rawData.map((k, v) => MapEntry(k.toString(), v))
            : <String, dynamic>{};
        _aidCtrl.add(OpenFalconAidEvent(evType, dataMap));
      }
      return null;
    });
  }

  static Stream<OpenFalconAidEvent> get onAidEvent {
    _ensureHandler();
    return _aidCtrl.stream;
  }

  static Future<OpenFalconDeviceInfo> getDeviceInfo() async {
    _ensureHandler();
    final res = await _channel.invokeMethod<dynamic>('device.getInfo');
    if (res is Map) {
      return OpenFalconDeviceInfo.fromJson(
        res.map((k, v) => MapEntry(k.toString(), v)),
      );
    }
    throw StateError('Invalid response from device.getInfo: $res');
  }

  static Future<void> showToast(String text, {int durationMs = 2200}) async {
    _ensureHandler();
    await _channel.invokeMethod<dynamic>('device.showToast', <String, dynamic>{
      'text': text,
      'durationMs': durationMs,
    });
  }

  static Future<void> setBrightness(int value) async {
    _ensureHandler();
    await _channel.invokeMethod<dynamic>(
      'device.setBrightness',
      <String, dynamic>{'value': value},
    );
  }

  static Future<String> setGripHand(String hand) async {
    _ensureHandler();
    final res = await _channel.invokeMethod<dynamic>(
      'device.setGripHand',
      <String, dynamic>{'hand': hand},
    );
    if (res is Map && res['gripHand'] != null) {
      return res['gripHand'].toString();
    }
    return hand;
  }

  static Future<void> finish() async {
    _ensureHandler();
    await _channel.invokeMethod<dynamic>('app.finish');
  }

  static Future<void> launchApp(String appId, {String page = 'index'}) async {
    _ensureHandler();
    await _channel.invokeMethod<dynamic>('app.launch', <String, dynamic>{
      'appId': appId,
      'page': page,
    });
  }

  static Future<double> getVolume() async {
    _ensureHandler();
    final res = await _channel.invokeMethod<dynamic>('audio.getVolume');
    if (res is Map) {
      final level = res['level'];
      if (level is num && level.isFinite) {
        return level.toDouble().clamp(0.0, 1.0);
      }
      final pct = res['percent'];
      if (pct is num && pct.isFinite) {
        return (pct.toDouble() / 100.0).clamp(0.0, 1.0);
      }
    }
    return 0.6;
  }

  static Future<double> setVolume(double level) async {
    _ensureHandler();
    final clamped = level.isFinite ? level.clamp(0.0, 1.0) : 0.6;
    final res = await _channel.invokeMethod<dynamic>(
      'audio.setVolume',
      <String, dynamic>{
        'percent': (clamped * 100.0).round(),
        'level': clamped,
      },
    );
    if (res is Map && res['level'] is num) {
      return (res['level'] as num).toDouble().clamp(0.0, 1.0);
    }
    return clamped;
  }

  /// Resolve virtual URIs (`app://`, `data://`, `tmp://`, `shared://`) to host filesystem paths.
  static String resolveUri(String uri, {OpenFalconDirs? dirs}) {
    String baseApp = dirs?.app ?? Platform.environment['OPENFALCON_DIR_APP'] ?? '';
    String baseData = dirs?.data ?? Platform.environment['OPENFALCON_DIR_DATA'] ?? '';
    String baseTmp = dirs?.tmp ?? Platform.environment['OPENFALCON_DIR_TMP'] ?? '/tmp';
    String baseShared = dirs?.shared ?? Platform.environment['OPENFALCON_DIR_SHARED'] ?? '';

    String cleanRel(String rel) {
      while (rel.startsWith('/')) {
        rel = rel.substring(1);
      }
      return rel.replaceAll('..', '');
    }

    if (uri.startsWith('app://')) {
      final rel = cleanRel(uri.substring(6));
      return rel.isEmpty ? baseApp : '$baseApp/$rel';
    }
    if (uri.startsWith('data://')) {
      final rel = cleanRel(uri.substring(7));
      return rel.isEmpty ? baseData : '$baseData/$rel';
    }
    if (uri.startsWith('tmp://')) {
      final rel = cleanRel(uri.substring(6));
      return rel.isEmpty ? baseTmp : '$baseTmp/$rel';
    }
    if (uri.startsWith('shared://')) {
      final rel = cleanRel(uri.substring(9));
      return rel.isEmpty ? baseShared : '$baseShared/$rel';
    }
    return uri;
  }

  /// Pure-black (#000000) Material 3 theme tuned for 240spx dictionary pen strip displays.
  static ThemeData buildStripTheme({Color seedColor = const Color(0xFF64B5F6)}) {
    final scheme = ColorScheme.fromSeed(
      seedColor: seedColor,
      brightness: Brightness.dark,
    ).copyWith(
      surface: Colors.black,
      surfaceContainerLowest: Colors.black,
      surfaceContainerLow: const Color(0xFF101318),
      surfaceContainer: const Color(0xFF171C24),
      surfaceContainerHigh: const Color(0xFF1E2530),
    );
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: Colors.black,
      fontFamily: 'HarmonyOS Sans SC',
      visualDensity: VisualDensity.compact,
    );
  }
}
