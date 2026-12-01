import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppState } from '../store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../theme/tokens';
import { AppHeader, DemoBanner } from './UI';
import { formatDateTime } from '../utils/format';

export function ChatThreadView({
  conversationId,
  viewerRole,
  onBack,
  onSwitchRole,
}: {
  conversationId: string;
  viewerRole: 'guest' | 'host';
  onBack: () => void;
  onSwitchRole: () => void;
}) {
  const { conversations, sendMessage, markConversationRead } = useAppState();
  const [draft, setDraft] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<string | undefined>();
  const listRef = useRef<FlatList>(null);

  const thread = conversations.find((c) => c.id === conversationId);

  useEffect(() => {
    markConversationRead(conversationId, viewerRole);
  }, [conversationId, viewerRole]);

  if (!thread) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppHeader title="Conversation" onBack={onBack} />
        <View style={styles.missing}>
          <Text style={styles.missingText}>Conversation not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const counterparty = viewerRole === 'guest' ? thread.hostName : thread.guestName;

  const handleSend = () => {
    if (!draft.trim() && !pendingAttachment) return;
    sendMessage(thread.id, draft, pendingAttachment, viewerRole);
    setDraft('');
    setPendingAttachment(undefined);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <DemoBanner
        roleLabel={viewerRole === 'guest' ? 'GUEST CHAT' : 'HOST CHAT'}
        note="Simulated Socket.IO messaging"
        onSwitchRole={onSwitchRole}
      />
      <AppHeader
        title={counterparty}
        subtitle={`${thread.apartmentTitle}${thread.bookingReference ? ` • ${thread.bookingReference}` : ''}`}
        onBack={onBack}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 4 : 0}
      >
        <FlatList
          ref={listRef}
          data={thread.messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const isMine = item.senderRole === viewerRole;
            return (
              <View style={[styles.bubbleWrap, isMine ? styles.alignEnd : styles.alignStart]}>
                <View style={[styles.bubble, isMine ? styles.myBubble : styles.theirBubble]}>
                  <Text style={[styles.msgText, isMine ? styles.myText : styles.theirText]}>
                    {item.text}
                  </Text>
                  {item.attachmentLabel ? (
                    <View style={styles.attachPill}>
                      <Ionicons
                        name="document-attach-outline"
                        size={14}
                        color={isMine ? BrandColors.warmGold : BrandColors.deepNavy}
                      />
                      <Text
                        style={[
                          styles.attachText,
                          { color: isMine ? BrandColors.ivory : BrandColors.deepNavy },
                        ]}
                      >
                        {item.attachmentLabel}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.metaRow}>
                    <Text style={[styles.timeText, isMine && { color: '#CBD5E1' }]}>
                      {formatDateTime(item.createdAt)}
                    </Text>
                    {isMine ? (
                      <Ionicons
                        name={item.read ? 'checkmark-done' : 'checkmark'}
                        size={13}
                        color={item.read ? BrandColors.warmGold : '#CBD5E1'}
                      />
                    ) : null}
                  </View>
                </View>
              </View>
            );
          }}
        />

        {pendingAttachment ? (
          <View style={styles.pendingAttachBar}>
            <Ionicons name="attach" size={16} color={BrandColors.deepNavy} />
            <Text style={styles.pendingAttachText}>{pendingAttachment}</Text>
            <TouchableOpacity onPress={() => setPendingAttachment(undefined)}>
              <Ionicons name="close-circle" size={18} color={SemanticColors.danger} />
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.composer}>
          <TouchableOpacity
            onPress={() =>
              setPendingAttachment(
                viewerRole === 'host' ? 'HouseGuide_Roamverly.pdf' : 'Arrival_Itinerary.jpg'
              )
            }
            style={styles.attachBtn}
            accessibilityLabel="Attach sample file"
          >
            <Ionicons name="attach" size={20} color={BrandColors.deepNavy} />
          </TouchableOpacity>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={`Message ${counterparty}...`}
            placeholderTextColor={SemanticColors.textMuted}
            style={styles.input}
            multiline
          />
          <TouchableOpacity onPress={handleSend} style={styles.sendBtn}>
            <Ionicons name="send" size={18} color={BrandColors.white} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: SemanticColors.background },
  flex: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  missingText: { ...Typography.body, color: SemanticColors.textSecondary },
  listContent: { padding: Spacing.lg, gap: 10 },
  bubbleWrap: { marginBottom: 4 },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  bubble: {
    maxWidth: '82%',
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  myBubble: {
    backgroundColor: BrandColors.deepNavy,
    borderBottomRightRadius: 4,
  },
  theirBubble: {
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: SemanticColors.border,
    borderBottomLeftRadius: 4,
  },
  msgText: { ...Typography.body },
  myText: { color: BrandColors.white },
  theirText: { color: BrandColors.charcoal },
  attachPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(233,162,59,0.16)',
  },
  attachText: { fontSize: 12, fontWeight: '600' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  timeText: { fontSize: 10, color: SemanticColors.textMuted },
  pendingAttachBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BrandColors.warmGoldSoft,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
  },
  pendingAttachText: { flex: 1, fontSize: 12, fontWeight: '600', color: BrandColors.deepNavy },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: BrandColors.white,
    borderTopWidth: 1,
    borderTopColor: SemanticColors.border,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: SemanticColors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    backgroundColor: SemanticColors.background,
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 9,
    color: BrandColors.charcoal,
    fontSize: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BrandColors.deepNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

