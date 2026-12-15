module.exports = (sequelize, DataTypes) => {
  const Kunjungan = sequelize.define("Kunjungan", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    anggota_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    faskes_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    riwayat_id: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    tanggal_kunjungan: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    nama_dokter: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    keluhan: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    diagnosis: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    tindakan_terapi: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    catatan: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: "kunjungan",
    timestamps: false
  });

  Kunjungan.associate = (models) => {
    Kunjungan.belongsTo(models.AnggotaKeluarga, {
      foreignKey: "anggota_id",
      as: "anggota",
      onDelete: "CASCADE"
    });
    Kunjungan.belongsTo(models.Faskes, {
      foreignKey: "faskes_id",
      as: "faskes",
      onDelete: "RESTRICT"
    });
    Kunjungan.belongsTo(models.RiwayatKesehatan, {
      foreignKey: "riwayat_id",
      as: "riwayat",
      onDelete: "SET NULL"
    });
    Kunjungan.hasMany(models.DokumenMedis, {
      foreignKey: "kunjungan_id",
      as: "dokumen",
      onDelete: "CASCADE"
    });
  };

  return Kunjungan;
};
