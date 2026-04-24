<script lang="ts">
	import type { CharacterAppearance } from './character-assets';

	export let appearance: CharacterAppearance;
	export let focused = true;
	export let dimmed = false;
	export let maxHeight = 191;
	export let baseHeight = 191;

	const assetRoot = '/assets/images';

	$: basePath = `${assetRoot}/${appearance.assetId}`;
	$: safeOutfitName =
		appearance.outfitName && appearance.outfitName !== 'undefined' ? appearance.outfitName : 'normal';
	$: neckPath = `${basePath}/${appearance.assetId}_neck_base.png`;
	$: clothesPath = `${basePath}/${appearance.assetId}_clothes_${safeOutfitName}.png`;
	$: facePath = `${basePath}/${appearance.assetId}_face_${appearance.faceConceptCode || 'normal'}_${
		appearance.moodCode || 'calm'
	}.png`;
	$: frontHairPath = `${basePath}/${appearance.assetId}_hair_front.png`;
	// Reserved for a later back-hair pass. Keep the path contract, but do not render this layer yet.
	$: backHairPath = `${basePath}/${appearance.assetId}_hair_base.png`;
	$: legacyPath = `${basePath}/${appearance.assetId}_${safeOutfitName}_${appearance.outfitStateCode ?? 0}_${
		appearance.moodCode
	}.png`;
	$: translateY = ((maxHeight - appearance.height) / baseHeight) * 86;
	$: anchorLeft =
		appearance.position === 'left'
			? '20%'
			: appearance.position === 'left-center'
				? '30%'
				: appearance.position === 'right-center'
					? '70%'
					: appearance.position === 'right'
						? '80%'
						: '50%';
	$: transform = `translateX(-50%) translateY(${translateY}vh) scale(${focused ? 1.02 : 1})`;

	function hideImage(event: Event) {
		(event.currentTarget as HTMLImageElement).style.display = 'none';
	}
</script>

<div
	class="sprite"
	class:dimmed
	style={`left:${anchorLeft}; transform:${transform}; z-index:${focused ? 2 : 1};`}
>
	{#if appearance.renderMode === 'layered'}
		<div class="sprite-stack" data-back-hair-reserved={backHairPath}>
			<img src={neckPath} alt="" class="sprite-layer base" on:error={hideImage} />
			<img src={frontHairPath} alt="" class="sprite-layer overlay" on:error={hideImage} />
			<img src={clothesPath} alt="" class="sprite-layer overlay" on:error={hideImage} />
			<img src={facePath} alt="" class="sprite-layer overlay" on:error={hideImage} />
		</div>
	{:else}
		<img src={legacyPath} alt="" class="legacy-sprite" on:error={hideImage} />
	{/if}
</div>

<style>
	.sprite {
		position: absolute;
		bottom: 0;
		height: min(74vh, 980px);
		height: min(74svh, 980px);
		pointer-events: none;
		transform-origin: bottom;
		transition:
			filter 180ms ease,
			transform 240ms ease;
		filter: drop-shadow(0 18px 30px rgba(0, 0, 0, 0.45));
	}

	.sprite.dimmed {
		filter: brightness(0.68) drop-shadow(0 18px 30px rgba(0, 0, 0, 0.45));
	}

	.sprite-stack {
		position: relative;
		display: flex;
		height: 100%;
		align-items: flex-end;
	}

	.sprite-layer,
	.legacy-sprite {
		height: 100%;
		width: auto;
		max-width: none;
		object-fit: contain;
		object-position: bottom center;
		user-select: none;
		-webkit-user-drag: none;
	}

	.sprite-layer.overlay {
		position: absolute;
		left: 0;
		bottom: 0;
	}

	.legacy-sprite {
		display: block;
	}

	@media (max-width: 560px) {
		.sprite {
			height: min(66vh, 780px);
			height: min(66svh, 780px);
		}
	}
</style>
